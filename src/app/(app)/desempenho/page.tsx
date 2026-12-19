import { PerformanceCenter } from '@/components/behavior/performance-center';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getPerformanceCenterData } from '@/modules/behavior/behavior-queries';

export const dynamic = 'force-dynamic';

export default async function DesempenhoPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const data = await getPerformanceCenterData(db, user.id);

  return <PerformanceCenter data={data} />;
}
