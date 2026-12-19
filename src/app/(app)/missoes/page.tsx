import { MissionsHub } from '@/components/behavior/missions-hub';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getMissionsHubData } from '@/modules/behavior/behavior-queries';

export const dynamic = 'force-dynamic';

export default async function MissoesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const data = await getMissionsHubData(db, user.id);

  return <MissionsHub initialData={data} />;
}
