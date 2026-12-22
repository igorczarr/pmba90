'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Target,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type {
  ReadinessVerdictCode,
  RegionalReadinessReport,
} from '@/modules/behavior/regional-readiness';
import { cn } from '@/lib/utils';

const VERDICT_STYLE: Record<
  ReadinessVerdictCode,
  { badge: 'neutral' | 'danger' | 'warning' | 'tactical' | 'success'; accent: string }
> = {
  dados_insuficientes: { badge: 'neutral', accent: 'border-l-[var(--border-strong)]' },
  abaixo_minimo: { badge: 'danger', accent: 'border-l-[var(--danger)]' },
  abaixo_corte: { badge: 'warning', accent: 'border-l-[var(--warning)]' },
  na_zona_de_corte: { badge: 'tactical', accent: 'border-l-[var(--tactical)]' },
  pronto_competitivo: { badge: 'success', accent: 'border-l-[var(--success)]' },
};

function formatSignedPoints(val: number | null): string {
  if (val === null) return '—';
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)} pts`;
}

export function ReadinessVerdictPanel({
  report,
}: {
  report: RegionalReadinessReport;
}) {
  const style = VERDICT_STYLE[report.verdictCode];
  const { hybridCutoff, cutoff } = report;
  const projectedPct = Math.max(0, Math.min(100, report.projectedObjectiveScore ?? 0));
  const cutoffPct = Math.max(0, Math.min(100, hybridCutoff.calibratedObjectiveCutoff));
  const targetPct = Math.max(0, Math.min(100, hybridCutoff.tacticalTargetScore));

  return (
    <section
      aria-label="Veredito de prontidão regional"
      className={cn(
        'border border-[var(--border)] border-l-4 bg-[var(--surface)] surface-elevated divide-y divide-[var(--border)]',
        style.accent
      )}
    >
      {/* Top verdict + comparative ruler */}
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={style.badge}>{report.verdictLabel}</Badge>
              <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                {cutoff.regionCode} · {cutoff.regionName} ·{' '}
                {cutoff.gender === 'feminino' ? 'Fem.' : 'Masc.'} ·{' '}
                {cutoff.modality === 'negros' ? 'Negros (30%)' : 'Ampla'}
              </span>
            </div>
            <p className="text-sm text-[var(--fg)] leading-relaxed">
              {report.verdictSummary}
            </p>
          </div>

          <div className="text-right font-mono tabular-nums space-y-0.5 shrink-0">
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              Projeção objetiva
            </p>
            <p className="text-3xl font-semibold tracking-tight">
              {report.projectedObjectiveScore !== null
                ? `${report.projectedObjectiveScore.toFixed(1)}`
                : '—'}
              <span className="text-sm font-normal text-[var(--fg-muted)]"> /100</span>
            </p>
            <p
              className={cn(
                'text-xs font-medium',
                report.gapToCutoff === null
                  ? 'text-[var(--fg-muted)]'
                  : report.gapToCutoff >= 0
                    ? 'text-[var(--success)]'
                    : 'text-[var(--danger)]'
              )}
            >
              {report.gapToCutoff !== null
                ? `${formatSignedPoints(report.gapToCutoff)} vs corte (${hybridCutoff.calibratedObjectiveCutoff.toFixed(1)})`
                : `Corte regional: ${hybridCutoff.calibratedObjectiveCutoff.toFixed(1)} pts`}
            </p>
          </div>
        </div>

        {/* Scale bar */}
        <div className="space-y-2">
          <div className="relative h-3 bg-[var(--bg)] border border-[var(--border)]">
            <div
              className="h-full bg-[var(--tactical)] transition-all"
              style={{ width: `${projectedPct}%` }}
            />
            <span
              title="Mínimo edital: 60 pts"
              className="absolute top-[-3px] bottom-[-3px] w-[2px] bg-[var(--danger)]"
              style={{ left: '60%' }}
            />
            <span
              title={`Corte regional: ${hybridCutoff.calibratedObjectiveCutoff.toFixed(1)} pts`}
              className="absolute top-[-4px] bottom-[-4px] w-[2px] bg-[var(--fg)]"
              style={{ left: `${cutoffPct}%` }}
            />
            <span
              title={`Meta tática: ${hybridCutoff.tacticalTargetScore.toFixed(1)} pts`}
              className="absolute top-[-4px] bottom-[-4px] w-[2px] bg-[var(--accent)]"
              style={{ left: `${targetPct}%` }}
            />
          </div>
          <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
            <span>Mínimo edital: <strong className="text-[var(--danger)]">60.0</strong></span>
            <span>Corte {cutoff.regionName}: <strong className="text-[var(--fg)]">{hybridCutoff.calibratedObjectiveCutoff.toFixed(1)}</strong></span>
            <span>Meta tática: <strong className="text-[var(--accent-ink)]">{hybridCutoff.tacticalTargetScore.toFixed(1)}</strong></span>
            {report.needsFullExamValidation && (
              <span className="text-[var(--warning)]">Aguardando simulado completo (≥60q)</span>
            )}
          </div>
        </div>

        {/* Source transparency strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
          <div className="border border-[var(--border)] bg-[var(--bg)] p-3 space-y-0.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              Âncora histórica (Web / Edital)
            </p>
            <p className="font-mono font-semibold tabular-nums">
              {hybridCutoff.historicalObjectiveCutoff.toFixed(2)} pts objetiva
              {cutoff.finalCombinedCutoff !== null
                ? ` · ${cutoff.finalCombinedCutoff.toFixed(2)}/200 final`
                : ''}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">{cutoff.sourceLabel}</p>
          </div>
          <div className="border border-[var(--border)] bg-[var(--bg)] p-3 space-y-0.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              Pulso da turma PMBA90 (anônimo)
            </p>
            {hybridCutoff.mode === 'hybrid_calibrated' ? (
              <>
                <p className="font-mono font-semibold tabular-nums text-[var(--success)]">
                  Calibrado · N={hybridCutoff.cohortSampleSize} · peso {hybridCutoff.platformWeightPct}%
                </p>
                <p className="text-[11px] text-[var(--fg-muted)] font-mono tabular-nums">
                  P50: {hybridCutoff.cohortP50Score?.toFixed(1) ?? '—'} · P75: {hybridCutoff.cohortP75Score?.toFixed(1) ?? '—'} · P90: {hybridCutoff.cohortP90Score?.toFixed(1) ?? '—'}
                </p>
              </>
            ) : (
              <>
                <p className="font-mono font-semibold tabular-nums">
                  Turma em formação: {hybridCutoff.cohortSampleSize}/{hybridCutoff.minRequiredForCalibration} candidatos
                </p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Abaixo de 15 alunos com simulado no polo, usamos 100% o histórico oficial.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Checklist gates + Improvement Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]">
        <div className="lg:col-span-5 p-5 space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            <Target className="h-4 w-4 text-[var(--accent-ink)]" />
            Critérios de prontidão real
          </h2>
          <ul className="space-y-2.5">
            {report.readinessGates.map((g) => (
              <li key={g.key} className="flex items-start gap-2.5 text-xs">
                {g.status === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--success)] shrink-0 mt-0.5" />
                ) : g.status === 'blocker' ? (
                  <AlertTriangle className="h-4 w-4 text-[var(--danger)] shrink-0 mt-0.5" />
                ) : (
                  <Clock className="h-4 w-4 text-[var(--warning)] shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{g.label}</span>
                    <span className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums shrink-0">
                      {g.currentLabel} / {g.targetLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--fg-muted)]">{g.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7 p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold">
              O que falta melhorar (pontos na mesa)
            </h2>
            <span className="font-mono text-[11px] text-[var(--fg-muted)]">
              Top alavancas por peso no edital
            </span>
          </div>

          {report.improvementPlan.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)] border border-[var(--border)] bg-[var(--bg)] p-4">
              Nenhuma lacuna crítica aberta no momento. Mantenha revisões FSRS e simulados completos para sustentar o patamar.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--bg)]">
              {report.improvementPlan.map((item) => (
                <li
                  key={item.subjectId}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold">{item.subjectName}</span>
                      <span className="font-mono text-[11px] font-semibold text-[var(--accent-ink)] tabular-nums">
                        +{item.recoverablePoints.toFixed(1)} pts
                      </span>
                      {item.dominantErrorCode && (
                        <Badge variant="warning">Erro {item.dominantErrorCode}</Badge>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                      Atual:{' '}
                      {item.currentAccuracyPct !== null
                        ? `${item.currentAccuracyPct}%`
                        : 'sem base'}{' '}
                      → Meta: {item.targetAccuracyPct}% · peso {item.expectedQuestionsInExam}q
                      {item.prioritySkills[0]
                        ? ` · foco: ${item.prioritySkills[0].skillCode}`
                        : ''}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="secondary" className="shrink-0">
                    <Link href={item.recommendedAction.href}>
                      {item.recommendedAction.label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <p className="flex items-start gap-1.5 text-[11px] text-[var(--fg-muted)] pt-1">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            {report.disclaimer}
          </p>
        </div>
      </div>
    </section>
  );
}
