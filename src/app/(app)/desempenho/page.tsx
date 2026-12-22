import { PerformanceCenter } from '@/components/behavior/performance-center';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getPerformanceCenterData } from '@/modules/behavior/behavior-queries';

export const dynamic = 'force-dynamic';

export default async function DesempenhoPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const data = await getPerformanceCenterData(db, user.id);

  return (
    <>
      <SectionSubnav
        activeHref="/desempenho"
        items={[
          { href: '/desempenho', label: 'Desempenho' },
          { href: '/missoes', label: 'Missões & Patentes' },
          { href: '/afiliados', label: 'Afiliados & Saldo' },
        ]}
      />
      <PerformanceCenter data={data} />
    </>
  );
}
