import { AffiliateDashboardClient } from '@/components/commerce/affiliate-dashboard-client';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getAffiliateDashboard } from '@/modules/commerce/affiliate-service';

export const dynamic = 'force-dynamic';

export default async function AfiliadosPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const data = await getAffiliateDashboard(getDb(), user.id);

  const isStaff = user.role === 'admin' || user.role === 'reviewer';
  const items = [
    { href: '/desempenho', label: 'Desempenho' },
    { href: '/missoes', label: 'Missões & Patentes' },
    { href: '/afiliados', label: 'Afiliados & Saldo' },
    ...(isStaff ? [{ href: '/admin/saques', label: 'Admin Saques' }] : []),
  ];

  return (
    <>
      <SectionSubnav activeHref="/afiliados" items={items} />
      <AffiliateDashboardClient initialData={data} />
    </>
  );
}
