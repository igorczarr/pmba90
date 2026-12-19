'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

const METHOD_RULES = [
  {
    code: '01',
    title: 'Inédita-First',
    detail: 'Precisão em questões inéditas separada de questões repetidas.',
  },
  {
    code: '02',
    title: 'FSRS-6 por habilidade',
    detail: 'Revisão espaçada agendada pelo skill_id, não por questão fixa.',
  },
  {
    code: '03',
    title: 'Taxonomia E1–E9',
    detail: 'Chute (E9) com confiança 1 não conta como conhecimento consolidado.',
  },
  {
    code: '04',
    title: 'Três bancos distintos',
    detail: 'Provas oficiais PMBA, acervo comentado e 30 simulados congelados.',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) {
          setError(res.error.message ?? 'Credenciais inválidas.');
          return;
        }
      } else {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email,
          password,
        });
        if (res.error) {
          setError(res.error.message ?? 'Não foi possível criar a conta.');
          return;
        }
      }

      router.push('/');
      router.refresh();
    } catch {
      setError('Falha ao conectar com o serviço de autenticação.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg)] text-[var(--fg)]">
      {/* Left Tactical Briefing Column */}
      <section className="lg:col-span-5 flex flex-col justify-between bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)] p-8 lg:p-12 border-b lg:border-b-0 lg:border-r border-[var(--sidebar-border)]">
        <div className="space-y-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#d4a843] font-mono text-xs font-semibold text-[#d4a843]">
              90
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight">PMBA 90</p>
              <p className="font-mono text-[11px] text-[var(--sidebar-muted)]">
                Soldado PMBA · Edital SAEB 02/2022
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t-2 border-[#d4a843] pt-6">
            <h1 className="text-2xl font-semibold tracking-tight leading-snug">
              Manual de campo para precisão, retenção e diagnóstico real.
            </h1>
            <p className="text-sm text-[var(--sidebar-muted)] leading-relaxed">
              Ambiente individual de preparação orientado por evidência: nenhuma
              métrica fictícia, separação rigorosa entre acertos reais e chutes.
            </p>
          </div>

          <dl className="divide-y divide-[var(--sidebar-border)] border-y border-[var(--sidebar-border)]">
            {METHOD_RULES.map((rule) => (
              <div key={rule.code} className="py-3 grid grid-cols-[2rem_1fr] gap-2">
                <dt className="font-mono text-xs text-[#d4a843] pt-0.5">
                  {rule.code}
                </dt>
                <dd>
                  <p className="text-sm font-medium text-[var(--sidebar-fg)]">
                    {rule.title}
                  </p>
                  <p className="text-xs text-[var(--sidebar-muted)] mt-0.5 leading-relaxed">
                    {rule.detail}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="font-mono text-[11px] text-[var(--sidebar-muted)] pt-8">
          Polícia Militar da Bahia · Regime de Treinamento Determinístico
        </p>
      </section>

      {/* Right Authentication Form Column */}
      <section className="lg:col-span-7 flex items-center p-8 lg:p-16">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">
              Acesso ao ambiente de treino
            </h2>
            <p className="text-sm text-[var(--fg-muted)]">
              Entre com sua conta ou cadastre o perfil inicial de candidato.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Modo de autenticação"
            className="flex gap-6 border-b border-[var(--border)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={cn(
                'pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
                mode === 'signin'
                  ? 'border-[var(--accent)] text-[var(--fg)]'
                  : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={cn(
                'pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
                mode === 'signup'
                  ? 'border-[var(--accent)] text-[var(--fg)]'
                  : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-xs font-medium">
                  Nome completo
                </label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium">
                E-mail
              </label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-medium">
                Senha (mínimo 8 caracteres)
              </label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="border-l-2 border-[var(--danger)] bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? 'Processando...'
                : mode === 'signin'
                  ? 'Acessar ambiente de treino'
                  : 'Criar conta e iniciar'}
            </Button>

            {mode === 'signup' && (
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                O primeiro usuário cadastrado recebe automaticamente permissão de
                administrador para importar provas e gerenciar gabaritos.
              </p>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
