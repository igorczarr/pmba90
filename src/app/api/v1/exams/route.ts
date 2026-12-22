import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  attemptResponses,
  attempts,
  competitionVersions,
  errorDiagnoses,
  examinationItems,
  examinations,
  questionVersions,
  questions,
  scoringRulesets,
  subjects,
} from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { getOrCreateStudyProfile } from '@/modules/behavior/behavior-service';
import {
  resolveRegionalCutoffContext,
  toExamRegionalBenchmark,
} from '@/modules/behavior/regional-queries';

const createExamSchema = z.object({
  title: z.string().min(3).max(120),
  examType: z.enum([
    'historical',
    'diagnostic',
    'custom',
    'error_recovery',
    'mixed',
  ]),
  competitionVersionCode: z.string().default('SAEB-02-2022'),
  durationMinutes: z.number().int().min(5).max(360).default(90),
  filters: z
    .object({
      subjectIds: z.array(z.string().uuid()).optional(),
      onlyUnseen: z.boolean().default(false),
      limit: z.number().int().min(1).max(80).default(24),
    })
    .optional(),
});

export async function GET() {
  try {
    const user = await requireSession();
    const db = getDb();

    const [rows, profile] = await Promise.all([
      db
        .select({
          attempt: attempts,
          examination: examinations,
        })
        .from(attempts)
        .innerJoin(examinations, eq(attempts.examinationId, examinations.id))
        .where(eq(attempts.userId, user.id))
        .orderBy(desc(attempts.startedAt))
        .limit(20),
      getOrCreateStudyProfile(db, user.id),
    ]);

    const regionalBenchmark = toExamRegionalBenchmark(
      await resolveRegionalCutoffContext(db, profile)
    );

    return NextResponse.json({
      regionalBenchmark,
      attempts: rows.map((r) => ({
        attemptId: r.attempt.id,
        examinationId: r.examination.id,
        title: r.examination.title,
        examType: r.examination.examType,
        status: r.attempt.status,
        startedAt: r.attempt.startedAt,
        submittedAt: r.attempt.submittedAt,
        durationMinutes: r.examination.durationMinutes,
        resultSnapshot: r.attempt.resultSnapshot,
      })),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = createExamSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Parâmetros inválidos para criar simulado.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const input = parsed.data;

    const [versionRow] = await db
      .select()
      .from(competitionVersions)
      .where(eq(competitionVersions.code, input.competitionVersionCode))
      .limit(1);

    if (!versionRow) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: `Edital '${input.competitionVersionCode}' não encontrado.`,
          },
        },
        { status: 404 }
      );
    }

    const [ruleset] = await db
      .select()
      .from(scoringRulesets)
      .where(
        and(
          eq(scoringRulesets.competitionVersionId, versionRow.id),
          eq(scoringRulesets.isActive, true)
        )
      )
      .limit(1);

    if (!ruleset) {
      return NextResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Ruleset de pontuação ativo não encontrado.',
          },
        },
        { status: 404 }
      );
    }

    const seenRows = await db
      .select({
        questionId: attemptResponses.questionId,
        isCorrect: attemptResponses.isCorrect,
        confidenceLevel: attemptResponses.confidenceLevel,
      })
      .from(attemptResponses)
      .where(eq(attemptResponses.userId, user.id));

    const seenIds = new Set(seenRows.map((r) => r.questionId));
    const errorQuestionIds = new Set(
      seenRows
        .filter((r) => !r.isCorrect || r.confidenceLevel <= 1)
        .map((r) => r.questionId)
    );

    if (input.examType === 'error_recovery') {
      const e9Rows = await db
        .select({ questionId: attemptResponses.questionId })
        .from(errorDiagnoses)
        .innerJoin(
          attemptResponses,
          eq(errorDiagnoses.responseId, attemptResponses.id)
        )
        .where(eq(errorDiagnoses.userId, user.id));
      for (const r of e9Rows) errorQuestionIds.add(r.questionId);
    }

    const allPublished = await db
      .select({
        questionId: questions.id,
        questionVersionId: questionVersions.id,
        subjectId: questions.subjectId,
        area: subjects.area,
        displayOrder: subjects.displayOrder,
      })
      .from(questions)
      .innerJoin(subjects, eq(questions.subjectId, subjects.id))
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
          input.filters?.subjectIds && input.filters.subjectIds.length > 0
            ? inArray(questions.subjectId, input.filters.subjectIds)
            : undefined
        )
      );

    let candidates = allPublished;
    if (input.examType === 'error_recovery' && errorQuestionIds.size > 0) {
      candidates = allPublished.filter((c) => errorQuestionIds.has(c.questionId));
    } else if (input.filters?.onlyUnseen) {
      candidates = allPublished.filter((c) => !seenIds.has(c.questionId));
    } else {
      // Diagnostic / mixed: prioritize unseen first while spreading across subjects
      candidates = [...allPublished].sort((a, b) => {
        const aSeen = seenIds.has(a.questionId) ? 1 : 0;
        const bSeen = seenIds.has(b.questionId) ? 1 : 0;
        if (aSeen !== bSeen) return aSeen - bSeen;
        return a.displayOrder - b.displayOrder;
      });
    }

    const limit = input.filters?.limit ?? 24;
    const chosen = candidates.slice(0, limit);

    if (chosen.length === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'NO_QUESTIONS_AVAILABLE',
            message: 'Nenhuma questão disponível para montar este simulado.',
          },
        },
        { status: 404 }
      );
    }

    const [createdExam] = await db
      .insert(examinations)
      .values({
        competitionVersionId: versionRow.id,
        scoringRulesetId: ruleset.id,
        createdByUserId: user.id,
        title: input.title,
        examType: input.examType,
        durationMinutes: input.durationMinutes,
        isOfficialTemplate: false,
        config: input.filters ?? {},
      })
      .returning();

    if (!createdExam) throw new Error('Falha ao criar simulado.');

    await db.insert(examinationItems).values(
      chosen.map((c, idx) => ({
        examinationId: createdExam.id,
        questionId: c.questionId,
        questionVersionId: c.questionVersionId,
        position: idx + 1,
        weight:
          c.area === 'general'
            ? ruleset.pointsPerGeneral
            : ruleset.pointsPerSpecific,
      }))
    );

    const [createdAttempt] = await db
      .insert(attempts)
      .values({
        userId: user.id,
        examinationId: createdExam.id,
        mode: input.examType === 'diagnostic' ? 'diagnostic' : 'exam',
        status: 'in_progress',
      })
      .returning();

    if (!createdAttempt) throw new Error('Falha ao iniciar tentativa do simulado.');

    return NextResponse.json(
      {
        examinationId: createdExam.id,
        attemptId: createdAttempt.id,
        itemCount: chosen.length,
        durationMinutes: createdExam.durationMinutes,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiErrorResponse(err);
  }
}
