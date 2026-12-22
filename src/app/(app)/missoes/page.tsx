import { MissionsHub } from '@/components/behavior/missions-hub';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getMissionsHubData } from '@/modules/behavior/behavior-queries';

export const dynamic = 'force-dynamic';

export default async function MissoesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const data = await getMissionsHubData(db, user.id);

  return (
    <>
      <SectionSubnav
        activeHref="/missoes"
        items={[
          { href: '/desempenho', label: 'Desempenho' },
          { href: '/missoes', label: 'Missões & Patentes' },
          { href: '/afiliados', label: 'Afiliados & Saldo' },
        ]}
      />
      <MissionsHub initialData={data} userName={user.name} />
    </>
  );
}
