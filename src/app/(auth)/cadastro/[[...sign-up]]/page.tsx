import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import { ClerkAuthBox } from '@/components/auth/clerk-auth-box';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function CadastroPage() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;

  if (!publishableKey || !secretKey) {
    return (
      <AuthShell>
        <Card className="border-[#D8C9AB] bg-[#FAF9F5] text-[#182D3B]">
          <CardHeader>
            <CardTitle>Configuração do Clerk pendente</CardTitle>
            <CardDescription className="text-[#4B5B66]">
              Defina as variáveis de ambiente do Clerk para habilitar o cadastro.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-[#4B5B66] font-mono">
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
      <ClerkAuthBox mode="sign-up" />
    </AuthShell>
  );
}
