import { NextRequest, NextResponse } from 'next/server';
import { asc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  competitionVersions,
  competitions,
  questions,
  skills,
  subjects,
  subtopics,
  topics,
} from '@/db/schema';
import { apiErrorResponse, requireSession } from '@/lib/auth-guards';

export async function GET(req: NextRequest) {
  try {
    await requireSession();
    const db = getDb();
    const versionCode = req.nextUrl.searchParams.get('versionCode');

    const versions = await db
      .select({
        version: competitionVersions,
        competition: competitions,
      })
      .from(competitionVersions)
      .innerJoin(
        competitions,
        eq(competitionVersions.competitionId, competitions.id)
      )
      .orderBy(asc(competitionVersions.createdAt));

    const target = versionCode
      ? versions.find((v) => v.version.code === versionCode)
      : versions[0];

    if (!target) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Nenhuma versão de edital encontrada.' } },
        { status: 404 }
      );
    }

    const subjectRows = await db
      .select()
      .from(subjects)
      .where(eq(subjects.competitionVersionId, target.version.id))
      .orderBy(asc(subjects.displayOrder));

    const topicRows = await db
      .select()
      .from(topics)
      .orderBy(asc(topics.displayOrder));

    const subtopicRows = await db
      .select()
      .from(subtopics)
      .orderBy(asc(subtopics.displayOrder));

    const skillRows = await db.select().from(skills);

    const questionCounts = await db
      .select({
        subjectId: questions.subjectId,
        count: sql<number>`count(*)::int`,
      })
      .from(questions)
      .where(eq(questions.status, 'published'))
      .groupBy(questions.subjectId);

    const countBySubject = new Map(
      questionCounts.map((c) => [c.subjectId, c.count])
    );

    const tree = subjectRows.map((subj) => ({
      ...subj,
      publishedQuestionsCount: countBySubject.get(subj.id) ?? 0,
      topics: topicRows
        .filter((t) => t.subjectId === subj.id)
        .map((t) => ({
          ...t,
          subtopics: subtopicRows
            .filter((st) => st.topicId === t.id)
            .map((st) => ({
              ...st,
              skills: skillRows.filter((sk) => sk.subtopicId === st.id),
            })),
        })),
    }));

    return NextResponse.json({
      competition: target.competition,
      version: target.version,
      subjects: tree,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
