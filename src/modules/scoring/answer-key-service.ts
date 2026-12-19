import { and, desc, eq } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  attemptResponses,
  attempts,
  competitionVersions,
  examinationItems,
  examinations,
  questionAnswerKeys,
  questionVersions,
  questions,
  scoringRulesets,
  subjects,
} from '@/db/schema';
import {
  type AnswerKeyStatus,
  type OptionLetter,
  gradeResponse,
  scoreExamination,
} from './scoring-engine';

export interface UpdateAnswerKeyInput {
  questionId: string;
  status: AnswerKeyStatus;
  correctLetter: OptionLetter | null;
  officialReason: string;
}

export interface UpdateAnswerKeyResult {
  newAnswerKeyId: string;
  versionNumber: number;
  recalculatedResponses: number;
  recalculatedAttempts: number;
}

export async function rectifyAnswerKeyAndRecalculate(
  db: Database,
  input: UpdateAnswerKeyInput
): Promise<UpdateAnswerKeyResult> {
  const [currentVersion] = await db
    .select({ id: questionVersions.id })
    .from(questionVersions)
    .where(
      and(
        eq(questionVersions.questionId, input.questionId),
        eq(questionVersions.isCurrent, true)
      )
    )
    .limit(1);

  if (!currentVersion) {
    throw new Error('Versão atual da questão não encontrada.');
  }

  const existingKeys = await db
    .select()
    .from(questionAnswerKeys)
    .where(eq(questionAnswerKeys.questionVersionId, currentVersion.id))
    .orderBy(desc(questionAnswerKeys.versionNumber));

  const nextVersionNumber = (existingKeys[0]?.versionNumber ?? 0) + 1;

  await db
    .update(questionAnswerKeys)
    .set({ isCurrent: false })
    .where(eq(questionAnswerKeys.questionVersionId, currentVersion.id));

  const [newKey] = await db
    .insert(questionAnswerKeys)
    .values({
      questionVersionId: currentVersion.id,
      versionNumber: nextVersionNumber,
      status: input.status,
      correctLetter: input.correctLetter,
      officialReason: input.officialReason,
      isCurrent: true,
    })
    .returning();

  if (!newKey) {
    throw new Error('Falha ao gravar nova versão de gabarito.');
  }

  const affectedResponses = await db
    .select({
      id: attemptResponses.id,
      attemptId: attemptResponses.attemptId,
      selectedLetter: attemptResponses.selectedLetter,
    })
    .from(attemptResponses)
    .where(eq(attemptResponses.questionVersionId, currentVersion.id));

  const affectedAttemptIds = new Set<string>();

  for (const resp of affectedResponses) {
    const outcome = gradeResponse(resp.selectedLetter, {
      id: newKey.id,
      status: newKey.status,
      correctLetter: newKey.correctLetter,
    });

    await db
      .update(attemptResponses)
      .set({
        answerKeyId: newKey.id,
        isCorrect: outcome.isCorrect,
      })
      .where(eq(attemptResponses.id, resp.id));

    affectedAttemptIds.add(resp.attemptId);
  }

  let recalculatedAttempts = 0;

  for (const attemptId of affectedAttemptIds) {
    const [attemptRow] = await db
      .select()
      .from(attempts)
      .where(eq(attempts.id, attemptId))
      .limit(1);

    if (
      !attemptRow ||
      !attemptRow.examinationId ||
      attemptRow.status !== 'submitted'
    ) {
      continue;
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

    if (!examRow) continue;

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
      .where(eq(attemptResponses.attemptId, attemptId));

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

    await db
      .update(attempts)
      .set({ resultSnapshot: snapshot })
      .where(eq(attempts.id, attemptId));

    recalculatedAttempts += 1;
  }

  return {
    newAnswerKeyId: newKey.id,
    versionNumber: newKey.versionNumber,
    recalculatedResponses: affectedResponses.length,
    recalculatedAttempts,
  };
}
