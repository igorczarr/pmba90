import { Badge } from '@/components/ui/badge';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import {
  getUserAnalyticsOverview,
  getUserSkillDiagnostics,
} from '@/modules/analytics/analytics-service';
import { ERROR_TAXONOMY } from '@/modules/learning-engine/error-classifier';

export const dynamic = 'force-dynamic';

const STATUS_LABELS: Record<
  string,
  { label: string; variant: 'neutral' | 'danger' | 'warning' | 'success' }
> = {
  amostra_insuficiente: { label: 'Amostra insuficiente', variant: 'neutral' },
  prioridade_alta: { label: 'Prioridade alta', variant: 'danger' },
  em_desenvolvimento: { label: 'Em desenvolvimento', variant: 'warning' },
  consolidada: { label: 'Consolidada', variant: 'success' },
};

export default async function DesempenhoPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const [overview, skills] = await Promise.all([
    getUserAnalyticsOverview(db, user.id),
    getUserSkillDiagnostics(db, user.id),
  ]);

  return (
    <div className="space-y-8">
      <header className="space-y-1 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-xs text-[var(--tactical)]">
          Relatório analítico · Amostra mínima n/20
        </p>
        <h1 className="text-xl font-semibold tracking-tight">
          Desempenho & Taxonomia de Erros
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Diagnóstico por habilidade, tempo médio, reincidência e separação entre inéditas e repetidas.
        </p>
      </header>

      {/* Volume & Speed Ruler */}
      <section className="grid grid-cols-2 lg:grid-cols-5 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--surface)]">
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Inédita confiável</p>
          <p className="font-mono text-xl font-semibold">
            {overview.reliableUnseenAccuracy !== null
              ? `${Math.round(overview.reliableUnseenAccuracy * 100)}%`
              : '—'}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Inédita bruta</p>
          <p className="font-mono text-xl font-semibold">
            {overview.rawUnseenAccuracy !== null
              ? `${Math.round(overview.rawUnseenAccuracy * 100)}%`
              : '—'}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Repetidas</p>
          <p className="font-mono text-xl font-semibold">
            {overview.repeatedAccuracy !== null
              ? `${Math.round(overview.repeatedAccuracy * 100)}%`
              : '—'}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Tempo médio</p>
          <p className="font-mono text-xl font-semibold">
            {overview.averageDurationSeconds !== null
              ? `${overview.averageDurationSeconds}s`
              : '—'}
          </p>
        </div>
        <div className="p-4 space-y-1 col-span-2 lg:col-span-1">
          <p className="text-xs text-[var(--fg-muted)]">Chutes (E9)</p>
          <p className="font-mono text-xl font-semibold text-[var(--warning)]">
            {overview.unseenChutesCount}
          </p>
        </div>
      </section>

      {/* Weekly Evolution */}
      <section className="space-y-3">
        <div className="border-b border-[var(--border)] pb-2">
          <h2 className="text-sm font-semibold tracking-tight">
            Evolução semanal (inéditas confiáveis)
          </h2>
        </div>
        {overview.weeklySeries.length === 0 ? (
          <p className="text-sm text-[var(--fg-muted)]">Sem dados semanais ainda.</p>
        ) : (
          <div className="overflow-x-auto border-y border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <th className="py-2 px-3 font-medium">Semana</th>
                  <th className="py-2 px-3 font-medium text-right">Inéditas</th>
                  <th className="py-2 px-3 font-medium text-right">Precisão confiável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {overview.weeklySeries.map((w) => (
                  <tr key={w.weekLabel}>
                    <td className="py-2 px-3 font-mono">{w.weekLabel}</td>
                    <td className="py-2 px-3 font-mono text-right">{w.unseenTotal}</td>
                    <td className="py-2 px-3 font-mono font-semibold text-right">
                      {w.reliableAccuracy !== null
                        ? `${Math.round(w.reliableAccuracy * 100)}%`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Error Taxonomy & Interventions */}
      <section className="space-y-3">
        <div className="border-b border-[var(--border)] pb-2">
          <h2 className="text-sm font-semibold tracking-tight">
            Diagnóstico de erros E1–E9 & intervenção recomendada
          </h2>
        </div>
        {overview.errorDistribution.length === 0 ? (
          <p className="text-sm text-[var(--fg-muted)]">
            Nenhum erro diagnosticado ainda.
          </p>
        ) : (
          <div className="overflow-x-auto border-y border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <th className="py-2.5 px-3 font-medium">Código</th>
                  <th className="py-2.5 px-3 font-medium">Causa</th>
                  <th className="py-2.5 px-3 font-medium">Intervenção recomendada</th>
                  <th className="py-2.5 px-3 font-medium text-right">Ocorrências</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {overview.errorDistribution.map((e) => {
                  const meta = ERROR_TAXONOMY[e.code];
                  return (
                    <tr key={e.code}>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[var(--accent)] whitespace-nowrap">
                        {e.code}
                      </td>
                      <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                        {meta.label}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--fg-muted)]">
                        {meta.intervention}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-right whitespace-nowrap">
                        {e.count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Full Skill Matrix */}
      <section className="space-y-3">
        <div className="border-b border-[var(--border)] pb-2">
          <h2 className="text-sm font-semibold tracking-tight">Matriz de habilidades</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Todas as habilidades do edital com progresso de amostra (meta inicial 20 inéditas confiáveis).
          </p>
        </div>
        <div className="overflow-x-auto border-y border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                <th className="py-2.5 px-3 font-medium">Código</th>
                <th className="py-2.5 px-3 font-medium">Disciplina</th>
                <th className="py-2.5 px-3 font-medium">Habilidade</th>
                <th className="py-2.5 px-3 font-medium text-right">Amostra</th>
                <th className="py-2.5 px-3 font-medium text-right">Precisão</th>
                <th className="py-2.5 px-3 font-medium text-right">Top erro</th>
                <th className="py-2.5 px-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {skills.map((sk) => {
                const st = STATUS_LABELS[sk.mastery.status] ?? {
                  label: sk.mastery.status,
                  variant: 'neutral' as const,
                };
                return (
                  <tr key={sk.skillId}>
                    <td className="py-2.5 px-3 font-mono font-semibold whitespace-nowrap">
                      {sk.skillCode}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--fg-muted)] whitespace-nowrap">
                      {sk.subjectName}
                    </td>
                    <td className="py-2.5 px-3 max-w-xs">{sk.skillName}</td>
                    <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                      {sk.mastery.sampleProgress.current}/
                      {sk.mastery.sampleProgress.target}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                      {sk.mastery.reliableAccuracy !== null
                        ? `${Math.round(sk.mastery.reliableAccuracy * 100)}%`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap">
                      {sk.topErrorCode ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
