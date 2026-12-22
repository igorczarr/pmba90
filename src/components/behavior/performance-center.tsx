'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type {
  CompetencyHeatmapItem,
  CompetencyState,
  ErrorIntelligenceSummary,
  ReadinessIndexResult,
  RetentionWindowRow,
} from '@/modules/behavior/performance-intelligence';
import type { RegionOptionDTO } from '@/modules/behavior/regional-queries';
import type { RegionalReadinessReport } from '@/modules/behavior/regional-readiness';
import { ReadinessVerdictPanel } from '@/components/behavior/readiness-verdict-panel';
import { RegionTargetSelector } from '@/components/behavior/region-target-selector';
import type { OverviewMetrics } from '@/modules/analytics/metrics';
import type { StreakSummary } from '@/modules/behavior/streak';
import { cn } from '@/lib/utils';

const STATE_META: Record<
  CompetencyState,
  { label: string; cellClass: string; badgeVariant: 'neutral' | 'danger' | 'warning' | 'success' | 'tactical' }
> = {
  nao_diagnosticada: {
    label: 'Não diagnosticada',
    cellClass: 'bg-[var(--surface-elevated)] text-[var(--fg-muted)] border-[var(--border)]',
    badgeVariant: 'neutral',
  },
  critica: {
    label: 'Crítica',
    cellClass: 'bg-[var(--danger)]/15 text-[var(--danger)] border-[var(--danger)]/40',
    badgeVariant: 'danger',
  },
  em_desenvolvimento: {
    label: 'Em desenvolvimento',
    cellClass: 'bg-[var(--warning)]/15 text-[var(--warning)] border-[var(--warning)]/40',
    badgeVariant: 'warning',
  },
  consolidada: {
    label: 'Consolidada',
    cellClass: 'bg-[var(--tactical)]/15 text-[var(--tactical)] border-[var(--tactical)]/40',
    badgeVariant: 'tactical',
  },
  dominada: {
    label: 'Dominada',
    cellClass: 'bg-[var(--success)]/18 text-[var(--success)] border-[var(--success)]/45',
    badgeVariant: 'success',
  },
};

export interface PerformanceCenterProps {
  data: {
    northStar: {
      retainedMasteryGains: number;
      consolidatedSkills: number;
      totalSkills: number;
    };
    readiness: ReadinessIndexResult;
    regionalReadiness: RegionalReadinessReport;
    availableRegions: RegionOptionDTO[];
    overview: OverviewMetrics;
    streak: StreakSummary;
    retentionWindows: RetentionWindowRow[];
    overallRetentionRate: number | null;
    heatmapSkills: CompetencyHeatmapItem[];
    errorIntelligence: ErrorIntelligenceSummary;
    dimensions: {
      knowledgePct: number;
      precisionPct: number | null;
      retentionPct: number | null;
      avgSeconds: number | null;
      consistencyDays30d: number;
    };
  };
}

export function PerformanceCenter({ data }: PerformanceCenterProps) {
  const [seriesMode, setSeriesMode] = useState<'novel' | 'repeated'>('novel');

  const subjectsGrouped = Array.from(
    data.heatmapSkills.reduce<Map<string, CompetencyHeatmapItem[]>>((map, sk) => {
      const arr = map.get(sk.subjectName) ?? [];
      arr.push(sk);
      map.set(sk.subjectName, arr);
      return map;
    }, new Map())
  );

  return (
    <div className="space-y-9 animate-enter">
      <header className="space-y-1.5 border-b border-[var(--border)] pb-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
          Análise de desempenho
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Desempenho, Retenção & Prontidão
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Habilidades realmente dominadas em questões inéditas e confirmadas após revisão.
        </p>
      </header>

      <RegionTargetSelector
        regions={data.availableRegions}
        initialRegionCode={
          data.regionalReadiness.isConfigured
            ? data.regionalReadiness.cutoff.regionCode
            : null
        }
        initialGender={
          data.regionalReadiness.isConfigured
            ? data.regionalReadiness.cutoff.gender
            : null
        }
        initialModality={
          data.regionalReadiness.isConfigured
            ? data.regionalReadiness.cutoff.modality
            : null
        }
        variant="compact"
      />

      <ReadinessVerdictPanel report={data.regionalReadiness} />

      {/* Main Summary + Readiness Index */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border border-[var(--border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)] bg-[var(--surface)] surface-elevated">
        <div className="lg:col-span-5 p-6 space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
            Habilidades dominadas
          </p>
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-4xl font-semibold tracking-tight text-[var(--fg)]">
              {data.northStar.retainedMasteryGains}
            </span>
            <span className="text-xs text-[var(--fg-muted)]">
              dominadas · {data.northStar.consolidatedSkills} consolidadas de {data.northStar.totalSkills}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Exige 20 questões inéditas com 80% de acerto em 3 sessões e retenção confirmada em revisão.
          </p>
        </div>

        <div className="lg:col-span-7 p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent)]">
                Índice de prontidão PMBA
              </p>
              <p className="text-xs text-[var(--fg-muted)]">
                {data.readiness.disclaimer}
              </p>
            </div>
            <span className="font-mono text-3xl font-semibold tracking-tight text-[var(--accent)]">
              {data.readiness.score}/100
            </span>
          </div>

          <div className="space-y-2.5">
            {data.readiness.components.map((c) => (
              <div key={c.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span>
                    {c.label}{' '}
                    <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                      · peso {c.weightPct}%
                    </span>
                  </span>
                  <span className="font-mono">
                    {c.valuePct !== null ? `${c.valuePct}%` : '—'}{' '}
                    <span className="text-[var(--fg-muted)]">
                      · +{c.contribution} pts
                    </span>
                  </span>
                </div>
                <Progress value={c.valuePct ?? 0} />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-1 pt-2 border-t border-[var(--border)] text-[11px] font-mono text-[var(--fg-muted)]">
            {data.readiness.benchmarks.map((b) => (
              <span key={b.score}>
                <strong className="text-[var(--fg)]">{b.score} pts</strong> · {b.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 5 Dimensions Ruler */}
      <section className="grid grid-cols-2 lg:grid-cols-5 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--surface)]">
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Conhecimento</p>
          <p className="font-mono text-xl font-semibold">{data.dimensions.knowledgePct}%</p>
          <p className="text-[11px] text-[var(--fg-muted)]">Habilidades consolidadas</p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Precisão inédita</p>
          <p className="font-mono text-xl font-semibold">
            {data.dimensions.precisionPct !== null ? `${data.dimensions.precisionPct}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Sem {data.overview.unseenChutesCount} chutes
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Retenção em revisão</p>
          <p className="font-mono text-xl font-semibold">
            {data.dimensions.retentionPct !== null ? `${data.dimensions.retentionPct}%` : '—'}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">Revisões bem-sucedidas</p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-[var(--fg-muted)]">Eficiência</p>
          <p className="font-mono text-xl font-semibold">
            {data.dimensions.avgSeconds !== null ? `${data.dimensions.avgSeconds}s` : '—'}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">Tempo médio/questão</p>
        </div>
        <div className="p-4 space-y-1 col-span-2 lg:col-span-1">
          <p className="text-xs text-[var(--fg-muted)]">Constância em 30d</p>
          <p className="font-mono text-xl font-semibold">
            {data.dimensions.consistencyDays30d}d
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Sequência atual: {data.streak.currentStreak}d
          </p>
        </div>
      </section>

      {/* Consistency 90d Heatmap + Retention D+1/D+7/D+30 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-2">
            <h2 className="text-sm font-semibold">
              Frequência nos últimos 90 dias
            </h2>
            <span className="font-mono text-[11px] text-[var(--fg-muted)]">
              Estud.: {data.streak.totalStudiedDays90d}d · Prat.: {data.streak.totalPracticedDays90d}d · Completos: {data.streak.totalBothDays90d}d · Recorde: {data.streak.longestStreak}d
            </span>
          </div>
          <div
            className="grid grid-cols-[repeat(15,minmax(0,1fr))] sm:grid-cols-[repeat(18,minmax(0,1fr))] gap-1 p-3 border border-[var(--border)] bg-[var(--surface)]"
            aria-label="Grade de consistência dos últimos 90 dias"
          >
            {data.streak.dailyHeatmap90d.map((d) => {
              const kindLabel =
                d.activityKind === 'both'
                  ? 'Estudado + Praticado'
                  : d.activityKind === 'practiced'
                    ? 'Praticado'
                    : d.activityKind === 'studied'
                      ? 'Estudado'
                      : d.activityKind === 'rest'
                        ? 'Descanso programado'
                        : d.activityKind === 'partial'
                          ? 'Parcial'
                          : 'Sem registro';
              return (
                <div
                  key={d.date}
                  title={`${d.date}: ${kindLabel} · ${d.studyCount} estudo(s), ${d.qualifiedCount} qualificadas (${d.count} total)`}
                  className={cn(
                    'h-3.5 w-full rounded-[1px] border',
                    d.activityKind === 'both'
                      ? 'bg-[var(--accent)] border-[var(--accent)]'
                      : d.activityKind === 'practiced'
                        ? 'bg-[var(--success)] border-[var(--success)]'
                        : d.activityKind === 'studied'
                          ? 'bg-[var(--tactical)] border-[var(--tactical)]'
                          : d.activityKind === 'partial'
                            ? 'bg-[var(--sand)]/55 border-[var(--sand)]'
                            : d.activityKind === 'rest'
                              ? 'bg-[var(--surface-elevated)] border-dashed border-[var(--border-strong)]'
                              : 'bg-[var(--bg)] border-[var(--border)]'
                  )}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 text-[11px] text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[var(--accent)] inline-block" /> Estudado + Praticado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[var(--success)] inline-block" /> Praticado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[var(--tactical)] inline-block" /> Estudado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[var(--sand)]/55 border border-[var(--sand)] inline-block" /> Parcial
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[var(--surface-elevated)] border border-dashed border-[var(--border-strong)] inline-block" /> Descanso programado
            </span>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-3">
          <div className="border-b border-[var(--border)] pb-2">
            <h2 className="text-sm font-semibold">Retenção ao longo do tempo</h2>
          </div>
          <div className="border-y border-[var(--border)] bg-[var(--surface)] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <th className="py-2 px-3 font-medium">Janela</th>
                  <th className="py-2 px-3 font-medium text-right">Amostra</th>
                  <th className="py-2 px-3 font-medium text-right">Taxa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {data.retentionWindows.map((w) => (
                  <tr key={w.window}>
                    <td className="py-2.5 px-3">
                      <span className="font-mono font-semibold mr-1.5">{w.window}</span>
                      <span className="text-[var(--fg-muted)]">{w.label}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right">
                      {w.retained}/{w.total}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-right">
                      {w.rate !== null ? `${Math.round(w.rate * 100)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Temporal Analysis: 1st Attempt vs Repeated */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
          <h2 className="text-sm font-semibold">
            Evolução temporal (1ª tentativa vs. repetidas)
          </h2>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setSeriesMode('novel')}
              className={cn(
                'rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer',
                seriesMode === 'novel'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border)] text-[var(--fg-muted)]'
              )}
            >
              1ª tentativa (inéditas)
            </button>
            <button
              type="button"
              onClick={() => setSeriesMode('repeated')}
              className={cn(
                'rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer',
                seriesMode === 'repeated'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border)] text-[var(--fg-muted)]'
              )}
            >
              Repetidas (resumo)
            </button>
          </div>
        </div>

        {seriesMode === 'novel' ? (
          data.overview.weeklySeries.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)]">Sem dados semanais ainda.</p>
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
                  {data.overview.weeklySeries.map((w) => (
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
          )
        ) : (
          <div className="border-y border-[var(--border)] bg-[var(--surface)] px-4 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <p className="text-[var(--fg-muted)]">
              Tentativas repetidas refletem familiaridade/memorização e não entram no cálculo de precisão inédita nem no Índice de Prontidão.
            </p>
            <span className="font-mono text-sm font-semibold">
              {data.overview.repeatedCount} repetidas ·{' '}
              {data.overview.repeatedAccuracy !== null
                ? `${Math.round(data.overview.repeatedAccuracy * 100)}%`
                : '—'}
            </span>
          </div>
        )}
      </section>

      {/* Competency Heatmap */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] pb-2">
          <h2 className="text-sm font-semibold">
            Heatmap de competências ({data.heatmapSkills.length} habilidades)
          </h2>
          <div className="flex flex-wrap gap-2 text-[11px] text-[var(--fg-muted)]">
            {(['nao_diagnosticada', 'critica', 'em_desenvolvimento', 'consolidada', 'dominada'] as const).map(
              (st) => (
                <Badge key={st} variant={STATE_META[st].badgeVariant}>
                  {STATE_META[st].label}
                </Badge>
              )
            )}
          </div>
        </div>

        <div className="space-y-4">
          {subjectsGrouped.map(([subjName, list]) => (
            <div key={subjName} className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--fg)]">{subjName}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {list.map((sk) => {
                  const meta = STATE_META[sk.state];
                  return (
                    <div
                      key={sk.skillId}
                      title={`${sk.skillName} (${sk.sampleCurrent}/${sk.sampleTarget})`}
                      className={cn(
                        'rounded-[2px] border px-2.5 py-2 flex items-center justify-between gap-2 text-xs',
                        meta.cellClass
                      )}
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold mr-1.5">
                          {sk.skillCode}
                        </span>
                        <span className="truncate inline-block max-w-[160px] align-bottom">
                          {sk.skillName}
                        </span>
                      </div>
                      <span className="font-mono shrink-0">
                        {sk.reliableAccuracy !== null
                          ? `${Math.round(sk.reliableAccuracy * 100)}%`
                          : `${sk.sampleCurrent}/${sk.sampleTarget}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Error Intelligence */}
      <section className="space-y-3">
        <div className="border-b border-[var(--border)] pb-2">
          <h2 className="text-sm font-semibold">Mapa de causas de erro</h2>
        </div>

        <p className="border-l-2 border-[var(--accent)] bg-[var(--surface)] px-4 py-3 text-xs leading-relaxed text-[var(--fg)]">
          <strong className="font-semibold">Conclusão pedagógica: </strong>
          {data.errorIntelligence.pedagogicalConclusion}
        </p>

        {data.errorIntelligence.breakdown.length > 0 && (
          <div className="overflow-x-auto border-y border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <th className="py-2.5 px-3 font-medium">Código</th>
                  <th className="py-2.5 px-3 font-medium">Causa</th>
                  <th className="py-2.5 px-3 font-medium">Intervenção recomendada</th>
                  <th className="py-2.5 px-3 font-medium text-right">%</th>
                  <th className="py-2.5 px-3 font-medium text-right">Qtd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {data.errorIntelligence.breakdown.map((e) => (
                  <tr key={e.code}>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[var(--accent)] whitespace-nowrap">
                      {e.code}
                    </td>
                    <td className="py-2.5 px-3 font-medium whitespace-nowrap">{e.label}</td>
                    <td className="py-2.5 px-3 text-[var(--fg-muted)]">{e.intervention}</td>
                    <td className="py-2.5 px-3 font-mono text-right">{e.pct}%</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-right">{e.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
