import { config } from 'dotenv';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  attempts,
  competitionVersions,
  examinationItems,
  examinations,
  questionSkillMap,
  questions,
  scoringRulesets,
  skills,
  subjects,
} from '@/db/schema';

config({ path: '.env.local' });

const FILES = [
  'fcc-2023.json',
  'fcc-2009.json',
  'simulado-2017.json',
  'simulado-2019.json',
];

const FCC_2009_TITLE = 'Prova Oficial PMBA 2009 — FCC (Gabarito Pendente)';

interface ExtractedQuestion {
  externalCode: string;
  subjectSlug: string;
  skillCodes: string[];
}

interface ExtractedBundle {
  questions: ExtractedQuestion[];
}

function sameStringSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  if (setA.size !== b.length) return false;
  for (const item of b) {
    if (!setA.has(item)) return false;
  }
  return true;
}

async function main() {
  const db = getDb();
  const dir = path.resolve(process.cwd(), 'data/extracted');

  const [versionRow] = await db
    .select({ id: competitionVersions.id })
    .from(competitionVersions)
    .where(eq(competitionVersions.code, 'SAEB-02-2022'))
    .limit(1);

  if (!versionRow) {
    throw new Error('Versão SAEB-02-2022 não encontrada.');
  }

  const [ruleset] = await db
    .select({
      pointsPerGeneral: scoringRulesets.pointsPerGeneral,
      pointsPerSpecific: scoringRulesets.pointsPerSpecific,
    })
    .from(scoringRulesets)
    .where(
      and(
        eq(scoringRulesets.competitionVersionId, versionRow.id),
        eq(scoringRulesets.isActive, true)
      )
    )
    .limit(1);

  if (!ruleset) {
    throw new Error('Ruleset ativo de SAEB-02-2022 não encontrado.');
  }

  const subjectRows = await db
    .select({ id: subjects.id, slug: subjects.slug, area: subjects.area })
    .from(subjects)
    .where(eq(subjects.competitionVersionId, versionRow.id));

  const subjectBySlug = new Map(
    subjectRows.map((s) => [s.slug, { id: s.id, area: s.area }])
  );
  const subjectAreaById = new Map(subjectRows.map((s) => [s.id, s.area]));

  const skillRows = await db
    .select({ id: skills.id, code: skills.code })
    .from(skills);
  const skillByCode = new Map(skillRows.map((s) => [s.code, s.id]));

  let totalUpdatedSubjects = 0;
  let totalUpdatedSkills = 0;
  let totalUnchanged = 0;
  let totalMissingInDb = 0;

  for (const file of FILES) {
    const raw = await readFile(path.join(dir, file), 'utf-8');
    const bundle = JSON.parse(raw) as ExtractedBundle;

    const codes = bundle.questions.map((q) => q.externalCode);
    const existingRows =
      codes.length > 0
        ? await db
            .select({
              id: questions.id,
              externalCode: questions.externalCode,
              subjectId: questions.subjectId,
            })
            .from(questions)
            .where(inArray(questions.externalCode, codes))
        : [];

    const existingByCode = new Map(
      existingRows
        .filter((r) => r.externalCode !== null)
        .map((r) => [r.externalCode!, r])
    );

    const existingIds = existingRows.map((r) => r.id);
    const skillMapRows =
      existingIds.length > 0
        ? await db
            .select({
              questionId: questionSkillMap.questionId,
              skillId: questionSkillMap.skillId,
              isPrimary: questionSkillMap.isPrimary,
            })
            .from(questionSkillMap)
            .where(inArray(questionSkillMap.questionId, existingIds))
        : [];

    const currentSkillsByQuestion = new Map<
      string,
      Array<{ skillId: string; isPrimary: boolean }>
    >();
    for (const sm of skillMapRows) {
      const list = currentSkillsByQuestion.get(sm.questionId) ?? [];
      list.push({ skillId: sm.skillId, isPrimary: sm.isPrimary });
      currentSkillsByQuestion.set(sm.questionId, list);
    }

    let updatedSubjects = 0;
    let updatedSkills = 0;
    let unchanged = 0;
    let missingInDb = 0;

    for (const q of bundle.questions) {
      const targetSubject = subjectBySlug.get(q.subjectSlug);
      if (!targetSubject) {
        throw new Error(
          `[${file}] subjectSlug ausente no Neon: ${q.subjectSlug} (${q.externalCode})`
        );
      }

      const targetSkillIds: string[] = [];
      for (const sc of q.skillCodes) {
        const sid = skillByCode.get(sc);
        if (!sid) {
          throw new Error(
            `[${file}] skillCode ausente no Neon: ${sc} (${q.externalCode})`
          );
        }
        if (!targetSkillIds.includes(sid)) {
          targetSkillIds.push(sid);
        }
      }

      const row = existingByCode.get(q.externalCode);
      if (!row) {
        missingInDb += 1;
        continue;
      }

      let changed = false;

      if (row.subjectId !== targetSubject.id) {
        await db
          .update(questions)
          .set({ subjectId: targetSubject.id, updatedAt: new Date() })
          .where(eq(questions.id, row.id));
        updatedSubjects += 1;
        changed = true;
      }

      const currentSkills = currentSkillsByQuestion.get(row.id) ?? [];
      const currentSkillIds = currentSkills.map((s) => s.skillId);
      const currentPrimaryId = currentSkills.find((s) => s.isPrimary)?.skillId;
      const expectedPrimaryId = targetSkillIds[0];

      const skillsMatch =
        sameStringSet(currentSkillIds, targetSkillIds) &&
        currentPrimaryId === expectedPrimaryId;

      if (!skillsMatch) {
        await db
          .delete(questionSkillMap)
          .where(eq(questionSkillMap.questionId, row.id));
        if (targetSkillIds.length > 0) {
          await db.insert(questionSkillMap).values(
            targetSkillIds.map((skillId, idx) => ({
              questionId: row.id,
              skillId,
              isPrimary: idx === 0,
            }))
          );
        }
        updatedSkills += 1;
        changed = true;
      }

      if (!changed) unchanged += 1;
    }

    totalUpdatedSubjects += updatedSubjects;
    totalUpdatedSkills += updatedSkills;
    totalUnchanged += unchanged;
    totalMissingInDb += missingInDb;

    console.log(
      `[backfill-taxonomy] ${file}: updatedSubjects=${updatedSubjects} updatedSkills=${updatedSkills} unchanged=${unchanged} missingInDb=${missingInDb}`
    );
  }

  // Sync examination_items.weight for FCC 2009 official draft template if untouched
  const [fcc2009Exam] = await db
    .select({ id: examinations.id })
    .from(examinations)
    .where(eq(examinations.title, FCC_2009_TITLE))
    .limit(1);

  if (fcc2009Exam) {
    const [attCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(attempts)
      .where(eq(attempts.examinationId, fcc2009Exam.id));
    const attCount = attCountRow?.count ?? 0;

    if (attCount === 0) {
      const items = await db
        .select({
          id: examinationItems.id,
          weight: examinationItems.weight,
          subjectId: questions.subjectId,
        })
        .from(examinationItems)
        .innerJoin(questions, eq(examinationItems.questionId, questions.id))
        .where(eq(examinationItems.examinationId, fcc2009Exam.id));

      let weightsUpdated = 0;
      for (const item of items) {
        const area = subjectAreaById.get(item.subjectId);
        if (!area) continue;
        const expectedWeight =
          area === 'general'
            ? ruleset.pointsPerGeneral
            : ruleset.pointsPerSpecific;
        if (Number(item.weight) !== Number(expectedWeight)) {
          await db
            .update(examinationItems)
            .set({ weight: expectedWeight })
            .where(eq(examinationItems.id, item.id));
          weightsUpdated += 1;
        }
      }
      console.log(
        `[backfill-taxonomy] FCC 2009 template: weightsUpdated=${weightsUpdated}`
      );
    } else {
      console.log(
        `[backfill-taxonomy] [skip-immutable] FCC 2009 template já possui ${attCount} tentativa(s)`
      );
    }
  }

  console.log(
    `[backfill-taxonomy] TOTAL: updatedSubjects=${totalUpdatedSubjects} updatedSkills=${totalUpdatedSkills} unchanged=${totalUnchanged} missingInDb=${totalMissingInDb}`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(
      '[backfill-taxonomy] ERRO:',
      err instanceof Error ? err.message : err
    );
    process.exit(1);
  });
