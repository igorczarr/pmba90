import { ArrowRight, BookOpenCheck, FileSpreadsheet, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import {
  getUserAnalyticsOverview,
  getUserSkillDiagnostics,
} from '@/modules/analytics/analytics-service';
import { ERROR_TAXONOMY } from '@/modules/learning-engine/error-classifier';

export const dynamic = 'force-dynamic';

function formatPct(val: number | null): string {
  if (val === null) return '—';
  return `${Math.round(val * 100)}%`;
}

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const [overview, skills] = await Promise.all([
    getUserAnalyticsOverview(db, user.id),
    getUserSkillDiagnostics(db, user.id),
  ]);

  if (overview.totalResponses === 0) {
    return (
      <div className="space-y-8 max-w-3xl">
        <header className="space-y-1.5 border-b border-[var(--border)] pb-4">
          <p className="font-mono text-xs text-[var(--tactical)]">
            Situação operacional · Sem histórico registrado
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Bem-vindo ao PMBA 90, {user.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Nenhum indicador fictício é exibido antes da sua linha de base real.
          </p>
        </header>

        <section className="border-l-2 border-[var(--accent)] bg-[var(--surface)] px-5 py-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold tracking-tight">
              Estabeleça sua linha de base real
            </h2>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              Execute o Diagnóstico Inicial ou resolva uma bateria guiada para mapear
              lacunas por habilidade, nível de confiança e causas de erro E1–E9.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/simulados">
                <FileSpreadsheet className="h-4 w-4" />
                Ir para Simulados
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/resolver">
                <BookOpenCheck className="h-4 w-4" />
                Resolver questões por disciplina
              </Link>
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const prioritySkills = skills
    .filter((s) => s.unseenTotal > 0)
    .sort((a, b) => {
      const aAcc = a.mastery.reliableAccuracy ?? 0;
      const bAcc = b.mastery.reliableAccuracy ?? 0;
      return aAcc - bAcc;
    })
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[var(--tactical)]">
            Briefing diário · Soldado PMBA
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            Painel Diagnóstico
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Separação estrita entre questões inéditas, chutes (E9) e repetidas.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/revisoes">
              <RotateCcw className="h-4 w-4" />
              Revisões ({overview.pendingReviewsToday})
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/resolver">
              Treinar agora
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </header>

      {/* Horizontal KPI Ruler */}
      <section
        aria-label="Indicadores principais"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--surface)]"
      >
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Precisão inédita confiável</p>
          <p className="text-2xl font-semibold font-mono text-[var(--fg)]">
            {formatPct(overview.reliableUnseenAccuracy)}
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            {overview.unseenReliableCorrect}/{overview.unseenReliableTotal} inéditas (exclui E9)
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Precisão bruta & chutes (E9)</p>
          <p className="text-2xl font-semibold font-mono text-[var(--fg)]">
            {formatPct(overview.rawUnseenAccuracy)}
          </p>
          <p className="text-xs text-[var(--warning)]">
            {overview.unseenChutesCount} acerto(s) por chute detectado(s)
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Volume real</p>
          <p className="text-2xl font-semibold font-mono text-[var(--fg)]">
            {overview.uniqueQuestions}{' '}
            <span className="text-xs font-sans font-normal text-[var(--fg-muted)]">
              únicas
            </span>
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            {overview.unseenCount} inéditas · {overview.repeatedCount} repetidas · {overview.totalResponses} resp.
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Revisões FSRS hoje</p>
          <p className="text-2xl font-semibold font-mono text-[var(--accent)]">
            {overview.pendingReviewsToday}
          </p>
          <p className="text-xs text-[var(--fg-muted)]">
            Habilidades vencidas na fila
          </p>
        </div>
      </section>

      {/* Asymmetric Breakdown: Subjects + Top Errors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-3">
          <div className="border-b border-[var(--border)] pb-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Precisão inédita por disciplina
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Apenas primeiras tentativas com confiança ≥ 2.
            </p>
          </div>
          <div className="space-y-3">
            {overview.bySubject.map((s) => {
              const pct =
                s.reliableAccuracy !== null
                  ? Math.round(s.reliableAccuracy * 100)
                  : 0;
              return (
                <div key={s.subjectId} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium">
                      {s.subjectName}{' '}
                      <span className="text-[var(--fg-muted)] font-normal">
                        · {s.area === 'general' ? 'Gerais' : 'Específicas'}
                      </span>
                    </span>
                    <span className="font-mono shrink-0">
                      {s.reliableAccuracy !== null ? `${pct}%` : '—'}{' '}
                      <span className="text-[var(--fg-muted)]">
                        ({s.unseenReliableCorrect}/{s.unseenReliableTotal}
                        {s.chutesCount > 0 ? ` · ${s.chutesCount} E9` : ''})
                      </span>
                    </span>
                  </div>
                  <Progress
                    value={pct}
                    barClassName={
                      s.area === 'specific' ? 'bg-[var(--tactical)]' : 'bg-[var(--accent)]'
                    }
                  />
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-3">
          <div className="border-b border-[var(--border)] pb-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Principais causas de erro
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Distribuição E1–E9 acumulada.
            </p>
          </div>
          {overview.errorDistribution.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)] py-2">
              Nenhum erro ou chute classificado até o momento.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
              {overview.errorDistribution.slice(0, 6).map((err) => {
                const info = ERROR_TAXONOMY[err.code];
                return (
                  <li
                    key={err.code}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-[var(--accent)] mr-2">
                        {err.code}
                      </span>
                      <span className="text-[var(--fg)]">{info.label}</span>
                    </div>
                    <span className="font-mono font-semibold text-[var(--fg)] shrink-0">
                      {err.count}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Priority Skills Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">
              Habilidades monitoradas
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Domínio consolidado apenas com ≥ 20 inéditas confiáveis em ≥ 3 sessões.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/desempenho">Ver relatório completo</Link>
          </Button>
        </div>

        <div className="overflow-x-auto bg-[var(--surface)] border-y border-[var(--border)]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                <th className="py-2.5 px-3 font-medium">Código</th>
                <th className="py-2.5 px-3 font-medium">Habilidade</th>
                <th className="py-2.5 px-3 font-medium">Disciplina</th>
                <th className="py-2.5 px-3 font-medium text-right">Amostra</th>
                <th className="py-2.5 px-3 font-medium text-right">Precisão</th>
                <th className="py-2.5 px-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {prioritySkills.map((sk) => (
                <tr key={sk.skillId}>
                  <td className="py-2.5 px-3 font-mono font-semibold whitespace-nowrap">
                    {sk.skillCode}
                  </td>
                  <td className="py-2.5 px-3 font-medium">{sk.skillName}</td>
                  <td className="py-2.5 px-3 text-[var(--fg-muted)] whitespace-nowrap">
                    {sk.subjectName}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                    {sk.mastery.sampleProgress.current}/{sk.mastery.sampleProgress.target}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                    {formatPct(sk.mastery.reliableAccuracy)}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <Badge
                      variant={
                        sk.mastery.status === 'consolidada'
                          ? 'success'
                          : sk.mastery.status === 'prioridade_alta'
                            ? 'danger'
                            : sk.mastery.status === 'amostra_insuficiente'
                              ? 'neutral'
                              : 'warning'
                      }
                    >
                      {sk.mastery.status.replace('_', ' ')}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
