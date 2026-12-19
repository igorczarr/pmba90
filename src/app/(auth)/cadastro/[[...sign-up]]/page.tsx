import { SignUp } from '@clerk/nextjs';
import { AuthShell } from '@/components/auth/auth-shell';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default function CadastroPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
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

  return (
    <AuthShell>
      <SignUp
        path="/cadastro"
        routing="path"
        signInUrl="/login"
        fallbackRedirectUrl="/"
      />
    </AuthShell>
  );
}
