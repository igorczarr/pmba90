import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/app-shell';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getSessionUser } from '@/lib/auth-guards';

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
            <p>1. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL` e `BETTER_AUTH_SECRET`.</p>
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

  return <AppShell user={user}>{children}</AppShell>;
}
