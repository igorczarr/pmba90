'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ClaimAccessClient({
  initialToken,
  isAuthenticated,
  userEmail,
}: {
  initialToken: string;
  isAuthenticated: boolean;
  userEmail: string | null;
}) {
  const router = useRouter();
  const [token, setToken] = useState(initialToken);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const loginHref = token.trim()
    ? `/login?redirect_url=${encodeURIComponent(`/ativar?token=${token.trim()}`)}`
    : '/login?redirect_url=%2Fativar';

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/access/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim() }),
        signal: AbortSignal.timeout(10_000),
      });
      const data = (await res.json()) as {
        activated?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !data.activated) {
        setError(data.error?.message ?? 'Não foi possível vincular sua licença.');
        return;
      }
      setDone(true);
      window.setTimeout(() => router.push('/'), 1_000);
    } catch {
      setError('Tempo esgotado. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex items-center justify-center p-4">
      <div className="w-full max-w-md border border-[var(--border-strong)] bg-[var(--surface)] surface-panel">
        <div className="tac-discipline-banner p-5 space-y-1.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#C5A462]">
            [ Ativação de licença ]
          </p>
          <h1 className="font-display text-2xl font-bold uppercase text-[#F1EFE7]">
            Vincular acesso PMBA90
          </h1>
        </div>

        <div className="p-6 space-y-4">
          {done ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-[var(--success)] font-semibold">
                <CheckCircle2 className="h-5 w-5" />
                Licença vinculada com sucesso!
              </div>
              <p className="text-xs text-[var(--fg-muted)]">
                Redirecionando para o painel de estudos...
              </p>
            </div>
          ) : !isAuthenticated ? (
            <div className="space-y-4">
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Faça login com o Google (ou sua conta Clerk) para vincular esta licença de 12 meses ao seu perfil.
              </p>
              <Button asChild className="w-full">
                <Link href={loginHref}>
                  Entrar com Google para ativar
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleClaim(e)} className="space-y-4">
              <p className="text-xs text-[var(--fg-muted)]">
                Conta conectada: <strong className="text-[var(--fg)]">{userEmail}</strong>
              </p>
              <div className="space-y-1">
                <label htmlFor="claim-token" className="text-xs font-semibold">
                  Código de ativação recebido por e-mail
                </label>
                <input
                  id="claim-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Cole o token do seu e-mail"
                  className="w-full h-10 px-3 border border-[var(--border-strong)] bg-[var(--bg)] font-mono text-xs focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              {error && (
                <p className="text-xs text-[var(--danger)] border-l-2 border-[var(--danger)] pl-2.5">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                Ativar licença nesta conta
              </Button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
