import { redirect } from 'next/navigation';
import { AdminPayoutsClient } from '@/components/commerce/admin-payouts-client';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getAdminCommerceOverview } from '@/modules/commerce/admin-commerce-service';

export const dynamic = 'force-dynamic';

export default async function AdminSaquesPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.role !== 'admin' && user.role !== 'reviewer') {
    redirect('/');
  }

  const data = await getAdminCommerceOverview(getDb());

  return (
    <>
      <SectionSubnav
        activeHref="/admin/saques"
        items={[
          { href: '/desempenho', label: 'Desempenho' },
          { href: '/missoes', label: 'Missões & Patentes' },
          { href: '/afiliados', label: 'Afiliados & Saldo' },
          { href: '/admin/saques', label: 'Admin Saques' },
        ]}
      />
      <AdminPayoutsClient initialData={data} />
    </>
  );
}
