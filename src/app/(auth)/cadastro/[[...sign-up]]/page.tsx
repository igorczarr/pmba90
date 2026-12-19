import { SignUp } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CLERK_AUTH_APPEARANCE } from '@/lib/clerk-appearance';

export const dynamic = 'force-dynamic';

export default async function CadastroPage() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;

  if (!publishableKey || !secretKey) {
    return (
      <AuthShell>
        <Card>
          <CardHeader>
            <CardTitle>Configuração do Clerk pendente</CardTitle>
            <CardDescription>
              Defina as variáveis de ambiente do Clerk para habilitar o cadastro.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-[var(--fg-muted)] font-mono">
            <p>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</p>
            <p>CLERK_SECRET_KEY</p>
            <p>CLERK_WEBHOOK_SIGNING_SECRET</p>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  const { userId } = await auth();
  if (userId) {
    redirect('/');
  }

  return (
    <AuthShell>
      <SignUp
        path="/cadastro"
        routing="path"
        signInUrl="/login"
        fallbackRedirectUrl="/"
        appearance={CLERK_AUTH_APPEARANCE}
      />
    </AuthShell>
  );
}
