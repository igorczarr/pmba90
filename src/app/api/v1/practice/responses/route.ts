import { NextRequest, NextResponse } from 'next/server';
import { and, asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, getTransactionalDb } from '@/db';
import {
  attemptResponses,
  attempts,
  errorDiagnoses,
  questionAnswerKeys,
  questionOptions,
  questionSkillMap,
  questionVersions,
  questions,
  reviewEvents,
  reviewStates,
  skills,
} from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';
import { recordLearningEvent } from '@/modules/behavior/events';
import { syncUnitValidationForSkill } from '@/modules/library/library-service';
import { XP_VALUES, awardXpIfNew } from '@/modules/behavior/gamification';
import { suggestErrorDiagnoses } from '@/modules/learning-engine/error-classifier';
import { optionLetterSchema } from '@/modules/questions/import-schema';
import {
  mapOutcomeToFsrsRating,
  scheduleNextSkillReview,
} from '@/modules/revision-engine/fsrs-scheduler';
import { gradeResponse } from '@/modules/scoring/scoring-engine';

const submitResponseSchema = z.object({
  attemptId: z.string().uuid(),
  questionVersionId: z.string().uuid(),
  selectedLetter: optionLetterSchema.nullable(),
  confidenceLevel: z.number().int().min(1).max(4),
  durationSeconds: z.number().int().min(0).max(7200).default(0),
  flaggedForReview: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireSession();
    const raw: unknown = await req.json();
    const parsed = submitResponseSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos ao registrar resposta.',
            details: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const txDb = getTransactionalDb();
    const now = new Date();

    const payload = await txDb.transaction(async (tx) => {
      const [attemptRow] = await tx
        .select()
        .from(attempts)
        .where(
          and(eq(attempts.id, input.attemptId), eq(attempts.userId, user.id))
        )
        .limit(1);

      if (!attemptRow) {
        return { kind: 'not_found' as const, message: 'Tentativa não encontrada.' };
      }
      if (attemptRow.status !== 'in_progress') {
        return {
          kind: 'conflict' as const,
          message: 'Esta tentativa já foi finalizada.',
        };
      }

      const [versionRow] = await tx
        .select({
          version: questionVersions,
          question: questions,
        })
        .from(questionVersions)
        .innerJoin(questions, eq(questionVersions.questionId, questions.id))
        .where(eq(questionVersions.id, input.questionVersionId))
        .limit(1);

      if (!versionRow) {
        return { kind: 'not_found' as const, message: 'Versão da questão não encontrada.' };
      }

      const [answerKey] = await tx
        .select()
        .from(questionAnswerKeys)
        .where(
          and(
            eq(questionAnswerKeys.questionVersionId, input.questionVersionId),
            eq(questionAnswerKeys.isCurrent, true)
          )
        )
        .limit(1);

      if (!answerKey) {
        throw new Error('Gabarito atual não localizado para a questão.');
      }

      // Check existing response within the same attempt (for exam autosave/update)
      const [existingInAttempt] = await tx
        .select()
        .from(attemptResponses)
        .where(
          and(
            eq(attemptResponses.attemptId, attemptRow.id),
            eq(attemptResponses.questionId, versionRow.question.id)
          )
        )
        .limit(1);

      const grade = gradeResponse(input.selectedLetter, {
        id: answerKey.id,
        status: answerKey.status,
        correctLetter: answerKey.correctLetter,
      });

      if (existingInAttempt && attemptRow.mode === 'exam') {
        await tx
          .update(attemptResponses)
          .set({
            selectedLetter: input.selectedLetter,
            isCorrect: grade.isCorrect,
            confidenceLevel: input.confidenceLevel,
            durationSeconds: input.durationSeconds,
            flaggedForReview: input.flaggedForReview,
            answeredAt: now,
          })
          .where(eq(attemptResponses.id, existingInAttempt.id));

        return {
          kind: 'exam_saved' as const,
          responseId: existingInAttempt.id,
        };
      }

      const priorCountRows = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(attemptResponses)
        .where(
          and(
            eq(attemptResponses.userId, user.id),
            eq(attemptResponses.questionId, versionRow.question.id)
          )
        );

      const priorCount = priorCountRows[0]?.count ?? 0;
      const isFirstSeen = priorCount === 0;

      const [insertedResp] = await tx
        .insert(attemptResponses)
        .values({
          attemptId: attemptRow.id,
          userId: user.id,
          questionId: versionRow.question.id,
          questionVersionId: versionRow.version.id,
          answerKeyId: answerKey.id,
          selectedLetter: input.selectedLetter,
          isCorrect: grade.isCorrect,
          isFirstSeen,
          attemptNumberForQuestion: priorCount + 1,
          confidenceLevel: input.confidenceLevel,
          durationSeconds: input.durationSeconds,
          flaggedForReview: input.flaggedForReview,
          answeredAt: now,
        })
        .returning({ id: attemptResponses.id });

      if (!insertedResp) {
        throw new Error('Falha ao gravar resposta.');
      }
      const savedResponseId = insertedResp.id;

      if (attemptRow.mode === 'exam') {
        return {
          kind: 'exam_saved' as const,
          responseId: savedResponseId,
        };
      }

      // Pedagógico: habilidades associadas + classificação automática de erro + FSRS
      const mappedSkills = await tx
        .select({
          skillId: questionSkillMap.skillId,
          isPrimary: questionSkillMap.isPrimary,
          skillCode: skills.code,
          skillName: skills.name,
        })
        .from(questionSkillMap)
        .innerJoin(skills, eq(questionSkillMap.skillId, skills.id))
        .where(eq(questionSkillMap.questionId, versionRow.question.id));

      const primarySkill =
        mappedSkills.find((s) => s.isPrimary) ?? mappedSkills[0];

      let priorCorrectCountOnSkill = 0;
      if (primarySkill) {
        const priorSkillCorrectRows = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(attemptResponses)
          .innerJoin(
            questionSkillMap,
            eq(attemptResponses.questionId, questionSkillMap.questionId)
          )
          .where(
            and(
              eq(attemptResponses.userId, user.id),
              eq(questionSkillMap.skillId, primarySkill.skillId),
              eq(attemptResponses.isCorrect, true)
            )
          );
        priorCorrectCountOnSkill = priorSkillCorrectRows[0]?.count ?? 0;
      }

      const suggestions = suggestErrorDiagnoses({
        isCorrect: grade.isCorrect,
        confidenceLevel: input.confidenceLevel,
        durationSeconds: input.durationSeconds,
        expectedSeconds: versionRow.question.expectedSeconds,
        priorCorrectCountOnSkill,
      });

      if (suggestions.length > 0) {
        await tx.insert(errorDiagnoses).values(
          suggestions.map((s) => ({
            responseId: savedResponseId,
            userId: user.id,
            errorCode: s.errorCode,
            isPrimary: s.isPrimary,
            isAutoSuggested: true,
            confirmedByUser: false,
            notes: s.reason,
          }))
        );
      }

      const fsrsRating = mapOutcomeToFsrsRating({
        isCorrect: grade.isCorrect,
        confidenceLevel: input.confidenceLevel,
        durationSeconds: input.durationSeconds,
        expectedSeconds: versionRow.question.expectedSeconds,
      });

      let fsrsSummary: {
        skillCode: string;
        skillName: string;
        dueAt: string;
        scheduledDays: number;
        fsrsState: string;
      } | null = null;

      for (const sk of mappedSkills) {
        const [existingState] = await tx
          .select()
          .from(reviewStates)
          .where(
            and(
              eq(reviewStates.userId, user.id),
              eq(reviewStates.skillId, sk.skillId)
            )
          )
          .limit(1);

        const scheduled = await scheduleNextSkillReview(
          existingState
            ? {
                skillId: sk.skillId,
                fsrsState: existingState.fsrsState,
                stability: existingState.stability,
                difficulty: existingState.difficulty,
                learningStep: existingState.learningStep,
                elapsedDays: existingState.elapsedDays,
                scheduledDays: existingState.scheduledDays,
                reps: existingState.reps,
                lapses: existingState.lapses,
                dueAt: existingState.dueAt,
                lastReviewAt: existingState.lastReviewAt,
              }
            : null,
          sk.skillId,
          fsrsRating,
          now
        );

        let reviewStateId = existingState?.id;

        if (!existingState) {
          const [createdState] = await tx
            .insert(reviewStates)
            .values({
              userId: user.id,
              skillId: sk.skillId,
              fsrsState: scheduled.nextState.fsrsState,
              stability: scheduled.nextState.stability,
              difficulty: scheduled.nextState.difficulty,
              learningStep: scheduled.nextState.learningStep,
              elapsedDays: scheduled.nextState.elapsedDays,
              scheduledDays: scheduled.nextState.scheduledDays,
              reps: scheduled.nextState.reps,
              lapses: scheduled.nextState.lapses,
              dueAt: scheduled.nextState.dueAt,
              lastReviewAt: scheduled.nextState.lastReviewAt,
              updatedAt: now,
            })
            .returning({ id: reviewStates.id });
          reviewStateId = createdState?.id;
        } else {
          await tx
            .update(reviewStates)
            .set({
              fsrsState: scheduled.nextState.fsrsState,
              stability: scheduled.nextState.stability,
              difficulty: scheduled.nextState.difficulty,
              learningStep: scheduled.nextState.learningStep,
              elapsedDays: scheduled.nextState.elapsedDays,
              scheduledDays: scheduled.nextState.scheduledDays,
              reps: scheduled.nextState.reps,
              lapses: scheduled.nextState.lapses,
              dueAt: scheduled.nextState.dueAt,
              lastReviewAt: scheduled.nextState.lastReviewAt,
              updatedAt: now,
            })
            .where(eq(reviewStates.id, existingState.id));
        }

        if (reviewStateId) {
          await tx.insert(reviewEvents).values({
            reviewStateId,
            userId: user.id,
            skillId: sk.skillId,
            responseId: savedResponseId,
            fsrsRating,
            wasUnseenQuestion: isFirstSeen,
            previousStability: scheduled.previousStability,
            newStability: scheduled.nextState.stability,
            previousDueAt: scheduled.previousDueAt,
            newDueAt: scheduled.nextState.dueAt,
            reviewedAt: now,
          });
        }

        if (sk.skillId === primarySkill?.skillId) {
          fsrsSummary = {
            skillCode: sk.skillCode,
            skillName: sk.skillName,
            dueAt: scheduled.nextState.dueAt.toISOString(),
            scheduledDays: scheduled.nextState.scheduledDays,
            fsrsState: scheduled.nextState.fsrsState,
          };
        }
      }

      const optionsWithAnalysis = await tx
        .select()
        .from(questionOptions)
        .where(eq(questionOptions.questionVersionId, versionRow.version.id))
        .orderBy(asc(questionOptions.displayOrder));

      // BIPL: registro idempotente de evento + XP antifarming (fora do caminho crítico de erro)
      await recordLearningEvent(tx, {
        eventType:
          attemptRow.mode === 'review' ? 'review_completed' : 'question_graded',
        userId: user.id,
        sessionId: attemptRow.id,
        entity: {
          questionId: versionRow.question.id,
          questionVersionId: versionRow.version.id,
          skillId: primarySkill?.skillId ?? null,
          subjectId: versionRow.question.subjectId,
        },
        result: {
          correct: grade.isCorrect,
          confidence: input.confidenceLevel,
          elapsedSeconds: input.durationSeconds,
          isFirstSeen,
          fsrsRating,
        },
        context: {
          activityMode: attemptRow.mode,
        },
        idempotencyKey: `resp:${savedResponseId}`,
        occurredAt: now,
      });

      const isReliable = input.confidenceLevel >= 2;
      if (grade.isCorrect && isReliable) {
        if (attemptRow.mode === 'review') {
          await awardXpIfNew(tx, {
            userId: user.id,
            sourceType: 'review_completed',
            sourceRefId: savedResponseId,
            xpAmount: XP_VALUES.review_completed,
            idempotencyKey: `xp:review:${savedResponseId}`,
            metadata: { skillCode: primarySkill?.skillCode ?? null },
          });
        } else if (isFirstSeen) {
          await awardXpIfNew(tx, {
            userId: user.id,
            sourceType: 'novel_correct_reliable',
            sourceRefId: versionRow.question.id,
            xpAmount: XP_VALUES.novel_correct_reliable,
            idempotencyKey: `xp:novel:${user.id}:${versionRow.question.id}`,
            metadata: { skillCode: primarySkill?.skillCode ?? null },
          });
        }
      }

      return {
        kind: 'pedagogical' as const,
        responseId: savedResponseId,
        isCorrect: grade.isCorrect,
        isFirstSeen,
        answerKey: {
          status: answerKey.status,
          correctLetter: answerKey.correctLetter,
          officialReason: answerKey.officialReason,
        },
        explanation: {
          objectiveExplanation: versionRow.version.objectiveExplanation,
          deepExplanation: versionRow.version.deepExplanation,
          conceptualFoundation: versionRow.version.conceptualFoundation,
          legalFoundation: versionRow.version.legalFoundation,
          resolutionStrategy: versionRow.version.resolutionStrategy,
          trapAnalysis: versionRow.version.trapAnalysis,
          options: optionsWithAnalysis.map((o) => ({
            letter: o.letter,
            text: o.text,
            distractorAnalysis: o.distractorAnalysis,
          })),
        },
        suggestedDiagnoses: suggestions,
        fsrs: fsrsSummary,
        primarySkillId: primarySkill?.skillId ?? null,
      };
    });

    if (payload.kind === 'not_found') {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: payload.message } },
        { status: 404 }
      );
    }
    if (payload.kind === 'conflict') {
      return NextResponse.json(
        { error: { code: 'CONFLICT', message: payload.message } },
        { status: 409 }
      );
    }

    if (payload.primarySkillId) {
      try {
        await syncUnitValidationForSkill(getDb(), user.id, payload.primarySkillId);
      } catch {
        // Non-blocking: response already committed safely
      }
    }

    return NextResponse.json(payload, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
