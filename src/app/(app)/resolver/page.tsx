import { asc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { questions, subjects } from '@/db/schema';
import { QuestionRunner } from '@/components/practice/question-runner';

export const dynamic = 'force-dynamic';

export default async function ResolverPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; subjectId?: string; autostart?: string }>;
}) {
  const params = await searchParams;
  const db = getDb();

  const subjectRows = await db
    .select({
      id: subjects.id,
      name: subjects.name,
    })
    .from(subjects)
    .orderBy(asc(subjects.displayOrder));

  const counts = await db
    .select({
      subjectId: questions.subjectId,
      count: sql<number>`count(*)::int`,
    })
    .from(questions)
    .where(eq(questions.status, 'published'))
    .groupBy(questions.subjectId);

  const countMap = new Map(counts.map((c) => [c.subjectId, c.count]));

  return (
    <QuestionRunner
      subjects={subjectRows.map((s) => ({
        id: s.id,
        name: s.name,
        publishedQuestionsCount: countMap.get(s.id) ?? 0,
      }))}
      initialMode={params.mode === 'review' ? 'review' : 'practice'}
      autoStart={params.autostart === '1'}
      initialSubjectId={params.subjectId ?? ''}
    />
  );
}
