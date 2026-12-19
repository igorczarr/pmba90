import { config } from 'dotenv';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { and, eq } from 'drizzle-orm';
import { getDb } from './index';
import {
  competitionVersions,
  competitions,
  scoringRulesets,
  skills,
  subjects,
  subtopics,
  topics,
} from './schema';
import { importQuestionBundle } from '@/modules/questions/import-service';

config({ path: '.env.local' });

interface SyllabusSeed {
  competition: {
    slug: string;
    agency: string;
    roleTitle: string;
    stateCode: string;
  };
  version: {
    code: string;
    status: 'historical' | 'active' | 'draft';
    boardName: string;
    examDate: string;
    publishedAt: string;
    totalQuestions: number;
    generalQuestions: number;
    specificQuestions: number;
    optionsCount: number;
    durationMinutes: number;
    minPassingScore: string;
    sourceUrl: string;
  };
  scoringRuleset: {
    name: string;
    pointsPerGeneral: string;
    pointsPerSpecific: string;
    wrongAnswerPenalty: string;
    blankAnswerPenalty: string;
    annulledPolicy: 'award_all' | 'exclude';
  };
  subjects: Array<{
    area: 'general' | 'specific';
    slug: string;
    name: string;
    displayOrder: number;
    topics: Array<{
      slug: string;
      name: string;
      displayOrder: number;
      subtopics: Array<{
        slug: string;
        name: string;
        displayOrder: number;
        skills: Array<{
          code: string;
          name: string;
          description?: string;
        }>;
      }>;
    }>;
  }>;
}

async function seedSyllabus() {
  const db = getDb();
  const syllabusPath = path.resolve(
    process.cwd(),
    'data/seed/saeb-2022-syllabus.json'
  );
  const rawSyllabus = await readFile(syllabusPath, 'utf-8');
  const data = JSON.parse(rawSyllabus) as SyllabusSeed;

  let [comp] = await db
    .select()
    .from(competitions)
    .where(eq(competitions.slug, data.competition.slug))
    .limit(1);

  if (!comp) {
    [comp] = await db
      .insert(competitions)
      .values(data.competition)
      .returning();
  }

  if (!comp) throw new Error('Falha ao criar concurso.');

  let [version] = await db
    .select()
    .from(competitionVersions)
    .where(
      and(
        eq(competitionVersions.competitionId, comp.id),
        eq(competitionVersions.code, data.version.code)
      )
    )
    .limit(1);

  if (!version) {
    [version] = await db
      .insert(competitionVersions)
      .values({
        competitionId: comp.id,
        ...data.version,
      })
      .returning();
  }

  if (!version) throw new Error('Falha ao criar versão do edital.');

  const existingRuleset = await db
    .select({ id: scoringRulesets.id })
    .from(scoringRulesets)
    .where(
      and(
        eq(scoringRulesets.competitionVersionId, version.id),
        eq(scoringRulesets.name, data.scoringRuleset.name)
      )
    )
    .limit(1);

  if (existingRuleset.length === 0) {
    await db.insert(scoringRulesets).values({
      competitionVersionId: version.id,
      ...data.scoringRuleset,
      isActive: true,
    });
  }

  let skillsCount = 0;

  for (const subj of data.subjects) {
    let [subjectRow] = await db
      .select()
      .from(subjects)
      .where(
        and(
          eq(subjects.competitionVersionId, version.id),
          eq(subjects.slug, subj.slug)
        )
      )
      .limit(1);

    if (!subjectRow) {
      [subjectRow] = await db
        .insert(subjects)
        .values({
          competitionVersionId: version.id,
          area: subj.area,
          slug: subj.slug,
          name: subj.name,
          displayOrder: subj.displayOrder,
        })
        .returning();
    }

    if (!subjectRow) continue;

    for (const top of subj.topics) {
      let [topicRow] = await db
        .select()
        .from(topics)
        .where(
          and(eq(topics.subjectId, subjectRow.id), eq(topics.slug, top.slug))
        )
        .limit(1);

      if (!topicRow) {
        [topicRow] = await db
          .insert(topics)
          .values({
            subjectId: subjectRow.id,
            slug: top.slug,
            name: top.name,
            displayOrder: top.displayOrder,
          })
          .returning();
      }

      if (!topicRow) continue;

      for (const sub of top.subtopics) {
        let [subRow] = await db
          .select()
          .from(subtopics)
          .where(
            and(
              eq(subtopics.topicId, topicRow.id),
              eq(subtopics.slug, sub.slug)
            )
          )
          .limit(1);

        if (!subRow) {
          [subRow] = await db
            .insert(subtopics)
            .values({
              topicId: topicRow.id,
              slug: sub.slug,
              name: sub.name,
              displayOrder: sub.displayOrder,
            })
            .returning();
        }

        if (!subRow) continue;

        for (const sk of sub.skills) {
          const existingSkill = await db
            .select({ id: skills.id })
            .from(skills)
            .where(eq(skills.code, sk.code))
            .limit(1);

          if (existingSkill.length === 0) {
            await db.insert(skills).values({
              subtopicId: subRow.id,
              code: sk.code,
              name: sk.name,
              description: sk.description ?? null,
            });
            skillsCount += 1;
          }
        }
      }
    }
  }

  console.log(
    `Matriz SAEB 02/2022 sincronizada (${data.subjects.length} disciplinas, ${skillsCount} novas habilidades inseridas).`
  );

  const samplePath = path.resolve(
    process.cwd(),
    'data/seed/sample-questions.json'
  );
  const rawQuestions = await readFile(samplePath, 'utf-8');
  const report = await importQuestionBundle(db, JSON.parse(rawQuestions));
  console.log('Questões demonstrativas:', report);
}

seedSyllabus()
  .then(() => {
    console.log('Seed concluído com sucesso.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Erro no seed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
