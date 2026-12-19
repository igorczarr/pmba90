import { asc, sql } from 'drizzle-orm';
import { BankManager } from '@/components/banco/bank-manager';
import { getDb } from '@/db';
import { questionSources, questions, subjects } from '@/db/schema';
import { getSessionUser } from '@/lib/auth-guards';

export const dynamic = 'force-dynamic';

export default async function BancoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) return null;

  const params = await searchParams;
  const initialQuery = params.q?.trim() ?? '';

  const db = getDb();
  const [subjectRows, statsRows] = await Promise.all([
    db
      .select({ id: subjects.id, name: subjects.name })
      .from(subjects)
      .orderBy(asc(subjects.displayOrder)),
    db
      .select({
        originType: questions.originType,
        status: questions.status,
        sourceTitle: questionSources.title,
        count: sql<number>`count(*)::int`,
      })
      .from(questions)
      .innerJoin(questionSources, sql`${questions.sourceId} = ${questionSources.id}`)
      .groupBy(questions.originType, questions.status, questionSources.title),
  ]);

  let officialPublished = 0;
  let officialDraft = 0;
  let archivePublished = 0;
  let archiveDraft = 0;
  let commentedDaily = 0;

  for (const r of statsRows) {
    if (r.originType === 'official') {
      if (r.status === 'published') officialPublished += r.count;
      else officialDraft += r.count;
    } else if (r.originType === 'user_archive') {
      if (r.status === 'published') archivePublished += r.count;
      else archiveDraft += r.count;
    } else if (r.sourceTitle.startsWith('Banco Comentado Dia a Dia')) {
      commentedDaily += r.count;
    }
  }

  return (
    <BankManager
      key={initialQuery}
      initialQuery={initialQuery}
      subjects={subjectRows}
      isAdmin={user.role === 'admin' || user.role === 'reviewer'}
      summary={{
        officialPublished,
        officialDraft,
        archivePublished,
        archiveDraft,
        commentedDaily,
      }}
    />
  );
}
