import Link from 'next/link';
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
import { getClerkEnvStatus } from '@/lib/clerk-env';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const { configured, isLocalDevWithProdKey } = getClerkEnvStatus();

  if (isLocalDevWithProdKey) {
    return (
      <AuthShell>
        <Card className="border-[#D8C9AB] bg-[#FAF9F5] text-[#182D3B]">
          <CardHeader>
            <CardTitle className="font-display text-xl">
              Chave de produção detectada em localhost
            </CardTitle>
            <CardDescription className="text-[#4B5B66]">
              Seu arquivo <code className="font-mono">.env.local</code> está usando
              chaves <code className="font-mono">pk_live_*</code> da Vercel, que não
              funcionam em <code className="font-mono">http://localhost:3000</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-[#4B5B66] leading-relaxed">
            <p>
              1. No Clerk Dashboard, alterne para a instância{' '}
              <strong className="text-[#182D3B]">Development</strong>.
            </p>
            <p>
              2. Em <strong className="text-[#182D3B]">API Keys</strong>, copie as
              chaves <code className="font-mono">pk_test_*</code> e{' '}
              <code className="font-mono">sk_test_*</code> para o seu{' '}
              <code className="font-mono">.env.local</code>.
            </p>
            <p>
              3. Mantenha as chaves <code className="font-mono">pk_live_*</code> /{' '}
              <code className="font-mono">sk_live_*</code> apenas na Vercel
              (Production) e reinicie <code className="font-mono">npm run dev</code>.
            </p>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  if (!configured) {
    return (
      <AuthShell>
        <Card className="border-[#D8C9AB] bg-[#FAF9F5] text-[#182D3B]">
          <CardHeader>
            <CardTitle>Configuração do Clerk pendente</CardTitle>
            <CardDescription className="text-[#4B5B66]">
              Defina as variáveis de ambiente do Clerk para habilitar o acesso.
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
      <div className="space-y-4">
        <ClerkAuthBox mode="sign-in" />
        <p className="text-center text-xs text-[#4B5B66]">
          Ainda não possui licença ativa?{' '}
          <Link
            href="/comprar"
            className="font-semibold text-[#7A5E1A] underline underline-offset-4 hover:text-[#182D3B]"
          >
            Adquirir acesso de 12 meses
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
