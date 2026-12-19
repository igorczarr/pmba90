import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  attemptResponses,
  attempts,
  competitionVersions,
  examinationItems,
  examinations,
  questionAnswerKeys,
  questions,
  scoringRulesets,
  subjects,
} from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { recordLearningEvent } from '@/modules/behavior/events';
import { XP_VALUES, awardXpIfNew } from '@/modules/behavior/gamification';
import { scoreExamination } from '@/modules/scoring/scoring-engine';

const submitExamSchema = z.object({
  attemptId: z.string().uuid().optional(),
  elapsedSeconds: z.number().int().min(0).max(86400).default(0),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession();
    const { id: paramId } = await context.params;
    const raw: unknown = await req.json().catch(() => ({}));
    const parsed = submitExamSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos para finalizar simulado.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const targetAttemptId = parsed.data.attemptId ?? paramId;

    let [attemptRow] = await db
      .select()
      .from(attempts)
      .where(
        and(eq(attempts.id, targetAttemptId), eq(attempts.userId, user.id))
      )
      .limit(1);

    if (!attemptRow) {
      [attemptRow] = await db
        .select()
        .from(attempts)
        .where(
          and(
            eq(attempts.examinationId, paramId),
            eq(attempts.userId, user.id)
          )
        )
        .limit(1);
    }

    if (!attemptRow || !attemptRow.examinationId) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tentativa de simulado não encontrada.' } },
        { status: 404 }
      );
    }

    if (attemptRow.status === 'submitted' && attemptRow.resultSnapshot) {
      return NextResponse.json({
        attemptId: attemptRow.id,
        status: attemptRow.status,
        resultSnapshot: attemptRow.resultSnapshot,
      });
    }

    const [examRow] = await db
      .select({
        examination: examinations,
        ruleset: scoringRulesets,
        version: competitionVersions,
      })
      .from(examinations)
      .innerJoin(
        scoringRulesets,
        eq(examinations.scoringRulesetId, scoringRulesets.id)
      )
      .innerJoin(
        competitionVersions,
        eq(examinations.competitionVersionId, competitionVersions.id)
      )
      .where(eq(examinations.id, attemptRow.examinationId))
      .limit(1);

    if (!examRow) {
      throw new Error('Configuração da prova não encontrada.');
    }

    const itemRows = await db
      .select({
        questionId: examinationItems.questionId,
        questionVersionId: examinationItems.questionVersionId,
        subjectId: subjects.id,
        subjectName: subjects.name,
        area: subjects.area,
        keyId: questionAnswerKeys.id,
        keyStatus: questionAnswerKeys.status,
        keyLetter: questionAnswerKeys.correctLetter,
      })
      .from(examinationItems)
      .innerJoin(questions, eq(examinationItems.questionId, questions.id))
      .innerJoin(subjects, eq(questions.subjectId, subjects.id))
      .innerJoin(
        questionAnswerKeys,
        and(
          eq(
            questionAnswerKeys.questionVersionId,
            examinationItems.questionVersionId
          ),
          eq(questionAnswerKeys.isCurrent, true)
        )
      )
      .where(eq(examinationItems.examinationId, attemptRow.examinationId));

    const respRows = await db
      .select({
        questionVersionId: attemptResponses.questionVersionId,
        selectedLetter: attemptResponses.selectedLetter,
        isFirstSeen: attemptResponses.isFirstSeen,
        confidenceLevel: attemptResponses.confidenceLevel,
      })
      .from(attemptResponses)
      .where(eq(attemptResponses.attemptId, attemptRow.id));

    const snapshot = scoreExamination(
      itemRows.map((i) => ({
        questionId: i.questionId,
        questionVersionId: i.questionVersionId,
        subjectId: i.subjectId,
        subjectName: i.subjectName,
        area: i.area,
        answerKey: {
          id: i.keyId,
          status: i.keyStatus,
          correctLetter: i.keyLetter,
        },
      })),
      respRows,
      {
        pointsPerGeneral: Number(examRow.ruleset.pointsPerGeneral),
        pointsPerSpecific: Number(examRow.ruleset.pointsPerSpecific),
        wrongAnswerPenalty: Number(examRow.ruleset.wrongAnswerPenalty),
        blankAnswerPenalty: Number(examRow.ruleset.blankAnswerPenalty),
        annulledPolicy: examRow.ruleset.annulledPolicy,
        minPassingScore: Number(examRow.version.minPassingScore),
      }
    );

    const now = new Date();
    await db
      .update(attempts)
      .set({
        status: 'submitted',
        submittedAt: now,
        elapsedSeconds: parsed.data.elapsedSeconds,
        resultSnapshot: snapshot,
      })
      .where(eq(attempts.id, attemptRow.id));

    await recordLearningEvent(db, {
      eventType: 'exam_submitted',
      userId: user.id,
      sessionId: attemptRow.id,
      entity: { examinationId: attemptRow.examinationId },
      result: {
        simulatedScore: snapshot.simulatedScore,
        maxPossibleScore: snapshot.maxPossibleScore,
        unseenReliableCorrect: snapshot.unseenReliableCorrect,
        unseenReliableTotal: snapshot.unseenReliableTotal,
      },
      idempotencyKey: `exam:${attemptRow.id}`,
      occurredAt: now,
    });

    await awardXpIfNew(db, {
      userId: user.id,
      sourceType: 'exam_completed',
      sourceRefId: attemptRow.id,
      xpAmount: XP_VALUES.exam_completed,
      idempotencyKey: `xp:exam:${attemptRow.id}`,
    });

    return NextResponse.json({
      attemptId: attemptRow.id,
      status: 'submitted',
      resultSnapshot: snapshot,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
