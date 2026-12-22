import { and, eq, lte, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/app-shell';
import type { ShellNotification } from '@/components/shell/nav-items';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getDb } from '@/db';
import { questionReports, reviewStates } from '@/db/schema';
import { getSessionUser } from '@/lib/auth-guards';
import { resolveUserAccessGrant } from '@/modules/commerce/entitlement-service';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!process.env.DATABASE_URL) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg)]">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Configuração inicial do Neon PostgreSQL</CardTitle>
            <CardDescription>
              A aplicação foi construída com sucesso, mas DATABASE_URL ainda não
              está configurada no ambiente.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[var(--fg-muted)]">
            <p>1. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` e `CLERK_WEBHOOK_SIGNING_SECRET`.</p>
            <p>2. Execute `npm run db:push` para criar as 24 tabelas da Onda 1 no Neon.</p>
            <p>3. Execute `npm run db:seed` para carregar a matriz SAEB 02/2022 e as questões demonstrativas.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  const db = getDb();
  const access = await resolveUserAccessGrant(db, user);
  if (!access.allowed) {
    redirect('/comprar?sem-acesso=1');
  }

  const now = new Date();
  const isStaff = user.role === 'admin' || user.role === 'reviewer';

  const [reviewCountRows, reportCountRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reviewStates)
      .where(and(eq(reviewStates.userId, user.id), lte(reviewStates.dueAt, now))),
    isStaff
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(questionReports)
          .where(eq(questionReports.status, 'open'))
      : Promise.resolve([{ count: 0 }]),
  ]);

  const pendingReviewsToday = reviewCountRows[0]?.count ?? 0;
  const openReportsCount = reportCountRows[0]?.count ?? 0;

  const notifications: ShellNotification[] = [];
  if (pendingReviewsToday > 0) {
    notifications.push({
      id: 'reviews-due',
      title: `${pendingReviewsToday} ${pendingReviewsToday === 1 ? 'revisão pendente' : 'revisões pendentes'}`,
      detail: 'Habilidades no ponto ideal de revisão hoje.',
      href: '/revisoes',
      tone: 'accent',
    });
  }
  if (openReportsCount > 0) {
    notifications.push({
      id: 'open-reports',
      title: `${openReportsCount} ${openReportsCount === 1 ? 'reporte aberto' : 'reportes abertos'}`,
      detail: 'Questões aguardando triagem no banco.',
      href: '/banco',
      tone: 'warning',
    });
  }

  return (
    <AppShell user={user} notifications={notifications}>
      {children}
    </AppShell>
  );
}
