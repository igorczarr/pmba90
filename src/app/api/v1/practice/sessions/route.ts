import { NextRequest, NextResponse } from 'next/server';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  attemptResponses,
  attempts,
  examinationItems,
  examinations,
  questionOptions,
  questionSkillMap,
  questionSources,
  questionVersions,
  questions,
  recommendationLogs,
  skills,
  subjects,
} from '@/db/schema';
import type { MissionBlockSpec } from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getTodayReviewQueue } from '@/modules/revision-engine/review-service';

const createSessionSchema = z.object({
  mode: z.enum(['practice', 'diagnostic', 'exam', 'review', 'mission']),
  examinationId: z.string().uuid().optional(),
  recommendationId: z.string().uuid().optional(),
  filters: z
    .object({
      subjectId: z.string().uuid().optional(),
      skillId: z.string().uuid().optional(),
      onlyUnseen: z.boolean().optional(),
      originType: z
        .enum(['official', 'licensed', 'user_archive', 'ai_generated'])
        .optional(),
      bankMode: z.enum(['all', 'commented_daily', 'official_only']).optional(),
      limit: z.number().int().min(1).max(80).default(10),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = createSessionSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Parâmetros inválidos para iniciar sessão.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const { mode, examinationId, recommendationId, filters } = parsed.data;

    let selectedVersionIds: string[] = [];
    const fallbackNotices = new Map<string, string>();
    let examDurationMinutes: number | null = null;
    let missionContext: {
      recommendationId: string;
      rationale: string;
      durationMinutes: number;
      blocks: MissionBlockSpec[];
    } | null = null;

    if (examinationId) {
      const [examRow] = await db
        .select()
        .from(examinations)
        .where(eq(examinations.id, examinationId))
        .limit(1);

      if (!examRow) {
        return NextResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Simulado não encontrado.' } },
          { status: 404 }
        );
      }
      examDurationMinutes = examRow.durationMinutes;

      const items = await db
        .select()
        .from(examinationItems)
        .where(eq(examinationItems.examinationId, examinationId))
        .orderBy(asc(examinationItems.position));
      selectedVersionIds = items.map((i) => i.questionVersionId);
    } else if (mode === 'mission' && recommendationId) {
      const [recRow] = await db
        .select()
        .from(recommendationLogs)
        .where(
          and(
            eq(recommendationLogs.id, recommendationId),
            eq(recommendationLogs.userId, user.id)
          )
        )
        .limit(1);

      if (!recRow) {
        return NextResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Missão recomendada não encontrada.' } },
          { status: 404 }
        );
      }

      const seenRows = await db
        .select({ questionId: attemptResponses.questionId })
        .from(attemptResponses)
        .where(eq(attemptResponses.userId, user.id));
      const seenSet = new Set(seenRows.map((r) => r.questionId));
      const chosenVersions = new Set<string>();

      for (const block of recRow.blocks) {
        let skillQIds: string[] | null = null;
        if (block.skillId) {
          const mapped = await db
            .select({ questionId: questionSkillMap.questionId })
            .from(questionSkillMap)
            .where(eq(questionSkillMap.skillId, block.skillId));
          skillQIds = mapped.map((m) => m.questionId);
        }

        const cands = await db
          .select({
            questionId: questions.id,
            versionId: questionVersions.id,
          })
          .from(questions)
          .innerJoin(
            questionVersions,
            and(
              eq(questionVersions.questionId, questions.id),
              eq(questionVersions.isCurrent, true)
            )
          )
          .where(
            and(
              eq(questions.status, 'published'),
              block.subjectId ? eq(questions.subjectId, block.subjectId) : undefined,
              skillQIds && skillQIds.length > 0
                ? inArray(questions.id, skillQIds)
                : undefined
            )
          )
          .limit(40);

        const sorted = cands
          .filter((c) => !chosenVersions.has(c.versionId))
          .sort((a, b) => (seenSet.has(a.questionId) ? 1 : 0) - (seenSet.has(b.questionId) ? 1 : 0));

        for (const pick of sorted.slice(0, block.questionCount)) {
          chosenVersions.add(pick.versionId);
          selectedVersionIds.push(pick.versionId);
        }
      }

      // Fallback if mission blocks yielded zero questions
      if (selectedVersionIds.length === 0) {
        const fallback = await db
          .select({ versionId: questionVersions.id })
          .from(questions)
          .innerJoin(
            questionVersions,
            and(
              eq(questionVersions.questionId, questions.id),
              eq(questionVersions.isCurrent, true)
            )
          )
          .where(eq(questions.status, 'published'))
          .limit(6);
        selectedVersionIds = fallback.map((f) => f.versionId);
      }

      examDurationMinutes = recRow.durationMinutes;
      missionContext = {
        recommendationId: recRow.id,
        rationale: recRow.rationale,
        durationMinutes: recRow.durationMinutes,
        blocks: recRow.blocks,
      };
    } else if (mode === 'review') {
      const reviewQueue = await getTodayReviewQueue(db, user.id, {
        limit: filters?.limit ?? 15,
        subjectId: filters?.subjectId,
      });

      for (const item of reviewQueue.queue) {
        selectedVersionIds.push(item.selectedQuestion.question.questionVersionId);
        if (item.selectedQuestion.notice) {
          fallbackNotices.set(
            item.selectedQuestion.question.questionVersionId,
            item.selectedQuestion.notice
          );
        }
      }
    } else {
      let skillQuestionIds: string[] | null = null;
      if (filters?.skillId) {
        const mapped = await db
          .select({ questionId: questionSkillMap.questionId })
          .from(questionSkillMap)
          .where(eq(questionSkillMap.skillId, filters.skillId));
        skillQuestionIds = mapped.map((m) => m.questionId);
      }

      const seenRows = await db
        .select({ questionId: attemptResponses.questionId })
        .from(attemptResponses)
        .where(eq(attemptResponses.userId, user.id));
      const seenSet = new Set(seenRows.map((r) => r.questionId));

      const candidateRows = await db
        .select({
          questionId: questions.id,
          versionId: questionVersions.id,
          sourceTitle: questionSources.title,
        })
        .from(questions)
        .innerJoin(questionSources, eq(questions.sourceId, questionSources.id))
        .innerJoin(
          questionVersions,
          and(
            eq(questionVersions.questionId, questions.id),
            eq(questionVersions.isCurrent, true)
          )
        )
        .where(
          and(
            eq(questions.status, 'published'),
            filters?.subjectId
              ? eq(questions.subjectId, filters.subjectId)
              : undefined,
            filters?.originType
              ? eq(questions.originType, filters.originType)
              : filters?.bankMode === 'official_only'
                ? eq(questions.originType, 'official')
                : undefined,
            skillQuestionIds && skillQuestionIds.length > 0
              ? inArray(questions.id, skillQuestionIds)
              : undefined
          )
        );

      const bankFiltered =
        filters?.bankMode === 'commented_daily'
          ? candidateRows.filter((c) =>
              c.sourceTitle.startsWith('Banco Comentado Dia a Dia')
            )
          : candidateRows;

      const ordered = bankFiltered.sort((a, b) => {
        const aSeen = seenSet.has(a.questionId) ? 1 : 0;
        const bSeen = seenSet.has(b.questionId) ? 1 : 0;
        return aSeen - bSeen;
      });

      const finalCandidates = filters?.onlyUnseen
        ? ordered.filter((c) => !seenSet.has(c.questionId))
        : ordered;

      selectedVersionIds = finalCandidates
        .slice(0, filters?.limit ?? 10)
        .map((c) => c.versionId);
    }

    if (selectedVersionIds.length === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'NO_QUESTIONS_AVAILABLE',
            message:
              'Nenhuma questão disponível para os filtros selecionados.',
          },
        },
        { status: 404 }
      );
    }

    const dbAttemptMode = mode === 'mission' ? 'practice' : mode;
    const [createdAttempt] = await db
      .insert(attempts)
      .values({
        userId: user.id,
        examinationId: examinationId ?? null,
        mode: dbAttemptMode,
        status: 'in_progress',
      })
      .returning();

    if (!createdAttempt) {
      throw new Error('Falha ao criar tentativa de sessão.');
    }

    if (missionContext) {
      await db
        .update(recommendationLogs)
        .set({
          outcome: 'accepted',
          attemptId: createdAttempt.id,
          respondedAt: new Date(),
        })
        .where(eq(recommendationLogs.id, missionContext.recommendationId));
    }

    const versionRows = await db
      .select({
        question: questions,
        version: questionVersions,
        subject: subjects,
      })
      .from(questionVersions)
      .innerJoin(questions, eq(questionVersions.questionId, questions.id))
      .innerJoin(subjects, eq(questions.subjectId, subjects.id))
      .where(inArray(questionVersions.id, selectedVersionIds));

    const optionRows = await db
      .select()
      .from(questionOptions)
      .where(inArray(questionOptions.questionVersionId, selectedVersionIds))
      .orderBy(asc(questionOptions.displayOrder));

    const qIds = versionRows.map((v) => v.question.id);
    const skillRows = await db
      .select({
        questionId: questionSkillMap.questionId,
        isPrimary: questionSkillMap.isPrimary,
        skill: skills,
      })
      .from(questionSkillMap)
      .innerJoin(skills, eq(questionSkillMap.skillId, skills.id))
      .where(inArray(questionSkillMap.questionId, qIds));

    const rowByVersionId = new Map(versionRows.map((v) => [v.version.id, v]));

    const items = selectedVersionIds
      .map((vid, idx) => {
        const r = rowByVersionId.get(vid);
        if (!r) return null;
        return {
          position: idx + 1,
          questionId: r.question.id,
          questionVersionId: r.version.id,
          externalCode: r.question.externalCode,
          originType: r.question.originType,
          validationLevel: r.question.validationLevel,
          boardName: r.question.boardName,
          examYear: r.question.examYear,
          commandType: r.question.commandType,
          expectedSeconds: r.question.expectedSeconds,
          subject: {
            id: r.subject.id,
            name: r.subject.name,
            area: r.subject.area,
          },
          skills: skillRows
            .filter((sk) => sk.questionId === r.question.id)
            .map((sk) => ({
              id: sk.skill.id,
              code: sk.skill.code,
              name: sk.skill.name,
              isPrimary: sk.isPrimary,
            })),
          contextText: r.version.contextText,
          stem: r.version.stem,
          options: optionRows
            .filter((o) => o.questionVersionId === r.version.id)
            .map((o) => ({
              letter: o.letter,
              text: o.text,
            })),
          reviewNotice: fallbackNotices.get(r.version.id) ?? null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return NextResponse.json(
      {
        attemptId: createdAttempt.id,
        mode: createdAttempt.mode,
        durationMinutes: examDurationMinutes,
        missionContext,
        items,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiErrorResponse(err);
  }
}
