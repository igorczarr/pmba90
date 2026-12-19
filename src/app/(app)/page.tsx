import { CommandCenter } from '@/components/behavior/command-center';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getCommandCenterData } from '@/modules/behavior/behavior-queries';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const data = await getCommandCenterData(db, user.id);

  return <CommandCenter userName={user.name} initialData={data} />;
}
