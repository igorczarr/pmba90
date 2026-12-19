import { asc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { questions, subjects } from '@/db/schema';
import { QuestionRunner } from '@/components/practice/question-runner';
import { SectionSubnav } from '@/components/shell/section-subnav';

export const dynamic = 'force-dynamic';

export default async function ResolverPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    subjectId?: string;
    autostart?: string;
    recommendationId?: string;
  }>;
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
  const initialMode =
    params.mode === 'review'
      ? 'review'
      : params.mode === 'mission'
        ? 'mission'
        : 'practice';

  return (
    <>
      <SectionSubnav
        activeHref="/resolver"
        items={[
          { href: '/resolver', label: 'Questões' },
          { href: '/revisoes', label: 'Revisões' },
        ]}
      />
      <QuestionRunner
        subjects={subjectRows.map((s) => ({
          id: s.id,
          name: s.name,
          publishedQuestionsCount: countMap.get(s.id) ?? 0,
        }))}
        initialMode={initialMode}
        autoStart={params.autostart === '1' || initialMode === 'mission'}
        initialSubjectId={params.subjectId ?? ''}
        recommendationId={params.recommendationId}
      />
    </>
  );
}
