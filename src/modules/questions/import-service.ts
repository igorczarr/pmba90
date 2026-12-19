import { and, eq, inArray } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  competitionVersions,
  questionAnswerKeys,
  questionOptions,
  questionSkillMap,
  questionSources,
  questionVersions,
  questions,
  skills,
  subjects,
} from '@/db/schema';
import {
  type ImportQuestionItem,
  type QuestionImportBundle,
  questionImportBundleSchema,
} from './import-schema';

export interface ImportReport {
  sourceId: string;
  inserted: number;
  skipped: number;
  errors: Array<{ externalCode: string; reason: string }>;
}

const BATCH_SIZE = 50;

export async function importQuestionBundle(
  db: Database,
  rawBundle: unknown
): Promise<ImportReport> {
  const bundle: QuestionImportBundle = questionImportBundleSchema.parse(rawBundle);

  const [versionRow] = await db
    .select({ id: competitionVersions.id })
    .from(competitionVersions)
    .where(eq(competitionVersions.code, bundle.competitionVersionCode))
    .limit(1);

  if (!versionRow) {
    throw new Error(
      `Versão de edital '${bundle.competitionVersionCode}' não encontrada. Execute o seed inicial primeiro.`
    );
  }

  const subjectRows = await db
    .select({ id: subjects.id, slug: subjects.slug })
    .from(subjects)
    .where(eq(subjects.competitionVersionId, versionRow.id));

  const subjectBySlug = new Map(subjectRows.map((s) => [s.slug, s.id]));

  const allSkillCodes = Array.from(
    new Set(bundle.questions.flatMap((q) => q.skillCodes))
  );
  const skillRows =
    allSkillCodes.length > 0
      ? await db
          .select({ id: skills.id, code: skills.code })
          .from(skills)
          .where(inArray(skills.code, allSkillCodes))
      : [];

  const skillByCode = new Map(skillRows.map((sk) => [sk.code, sk.id]));

  const existingSource = await db
    .select({ id: questionSources.id })
    .from(questionSources)
    .where(
      and(
        eq(questionSources.title, bundle.source.title),
        eq(questionSources.originType, bundle.source.originType)
      )
    )
    .limit(1);

  let sourceId = existingSource[0]?.id;
  if (!sourceId) {
    const [insertedSource] = await db
      .insert(questionSources)
      .values({
        originType: bundle.source.originType,
        title: bundle.source.title,
        boardName: bundle.source.boardName ?? null,
        examYear: bundle.source.examYear ?? null,
        documentFilename: bundle.source.documentFilename ?? null,
        sourceUrl: bundle.source.sourceUrl ?? null,
        licenseNotes: bundle.source.licenseNotes ?? null,
        validationLevel: bundle.source.validationLevel,
      })
      .returning({ id: questionSources.id });

    if (!insertedSource) {
      throw new Error('Falha ao criar registro de question_sources.');
    }
    sourceId = insertedSource.id;
  }

  const allCodes = bundle.questions.map((q) => q.externalCode);
  const existingCodeSet = new Set<string>();
  for (let i = 0; i < allCodes.length; i += 200) {
    const chunkCodes = allCodes.slice(i, i + 200);
    const rows = await db
      .select({ externalCode: questions.externalCode })
      .from(questions)
      .where(inArray(questions.externalCode, chunkCodes));
    for (const r of rows) {
      if (r.externalCode) existingCodeSet.add(r.externalCode);
    }
  }

  let inserted = 0;
  let skipped = 0;
  const errors: Array<{ externalCode: string; reason: string }> = [];
  const validToInsert: Array<{ item: ImportQuestionItem; subjectId: string }> = [];
  const seenInBundle = new Set<string>();

  for (const item of bundle.questions) {
    if (existingCodeSet.has(item.externalCode) || seenInBundle.has(item.externalCode)) {
      skipped += 1;
      continue;
    }
    seenInBundle.add(item.externalCode);

    const subjectId = subjectBySlug.get(item.subjectSlug);
    if (!subjectId) {
      errors.push({
        externalCode: item.externalCode,
        reason: `Disciplina '${item.subjectSlug}' não encontrada na versão ${bundle.competitionVersionCode}.`,
      });
      continue;
    }

    const missingSkills = item.skillCodes.filter((code) => !skillByCode.has(code));
    if (missingSkills.length > 0) {
      errors.push({
        externalCode: item.externalCode,
        reason: `Habilidades não encontradas: ${missingSkills.join(', ')}`,
      });
      continue;
    }

    validToInsert.push({ item, subjectId });
  }

  for (let i = 0; i < validToInsert.length; i += BATCH_SIZE) {
    const batch = validToInsert.slice(i, i + BATCH_SIZE);

    const insertedQuestions = await db
      .insert(questions)
      .values(
        batch.map(({ item, subjectId }) => ({
          externalCode: item.externalCode,
          sourceId,
          subjectId,
          originType: bundle.source.originType,
          boardName: bundle.source.boardName ?? null,
          examYear: bundle.source.examYear ?? null,
          questionNumber: item.questionNumber ?? null,
          questionType: item.questionType,
          commandType: item.commandType,
          editorialDifficulty: item.editorialDifficulty,
          expectedSeconds: item.expectedSeconds,
          validationLevel: item.validationLevel ?? bundle.source.validationLevel,
          status: item.status,
        }))
      )
      .returning({ id: questions.id, externalCode: questions.externalCode });

    const qIdByCode = new Map(
      insertedQuestions.map((q) => [q.externalCode ?? '', q.id])
    );

    const versionsPayload = batch
      .map(({ item }) => {
        const questionId = qIdByCode.get(item.externalCode);
        if (!questionId) return null;
        return {
          externalCode: item.externalCode,
          row: {
            questionId,
            versionNumber: 1,
            isCurrent: true,
            contextText: item.contextText ?? null,
            stem: item.stem,
            sourcePage: item.sourcePage ?? null,
            objectiveExplanation: item.objectiveExplanation,
            deepExplanation: item.deepExplanation ?? null,
            conceptualFoundation: item.conceptualFoundation ?? null,
            legalFoundation: item.legalFoundation ?? null,
            resolutionStrategy: item.resolutionStrategy ?? null,
            trapAnalysis: item.trapAnalysis ?? null,
          },
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const insertedVersions = await db
      .insert(questionVersions)
      .values(versionsPayload.map((v) => v.row))
      .returning({ id: questionVersions.id, questionId: questionVersions.questionId });

    const vIdByQuestionId = new Map(
      insertedVersions.map((v) => [v.questionId, v.id])
    );

    const optionsValues: Array<typeof questionOptions.$inferInsert> = [];
    const answerKeysValues: Array<typeof questionAnswerKeys.$inferInsert> = [];
    const skillMapValues: Array<typeof questionSkillMap.$inferInsert> = [];

    for (const { item } of batch) {
      const questionId = qIdByCode.get(item.externalCode);
      if (!questionId) continue;
      const questionVersionId = vIdByQuestionId.get(questionId);
      if (!questionVersionId) continue;

      item.options.forEach((opt, idx) => {
        optionsValues.push({
          questionVersionId,
          letter: opt.letter,
          text: opt.text,
          distractorAnalysis: opt.distractorAnalysis ?? null,
          displayOrder: idx + 1,
        });
      });

      answerKeysValues.push({
        questionVersionId,
        versionNumber: 1,
        status: item.answerKey.status,
        correctLetter: item.answerKey.correctLetter ?? null,
        officialReason: item.answerKey.officialReason ?? null,
        isCurrent: true,
      });

      const seenSkills = new Set<string>();
      item.skillCodes.forEach((code, idx) => {
        const skillId = skillByCode.get(code);
        if (!skillId || seenSkills.has(skillId)) return;
        seenSkills.add(skillId);
        skillMapValues.push({
          questionId,
          skillId,
          isPrimary: idx === 0,
        });
      });
    }

    if (optionsValues.length > 0) {
      await db.insert(questionOptions).values(optionsValues);
    }
    if (answerKeysValues.length > 0) {
      await db.insert(questionAnswerKeys).values(answerKeysValues);
    }
    if (skillMapValues.length > 0) {
      await db.insert(questionSkillMap).values(skillMapValues);
    }

    inserted += insertedQuestions.length;
  }

  return { sourceId, inserted, skipped, errors };
}
