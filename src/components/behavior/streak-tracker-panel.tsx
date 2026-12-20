'use client';

import { useState } from 'react';
import { BookOpen, CheckCircle2, Flame, Share2, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type {
  HeatmapActivityKind,
  HeatmapDay,
} from '@/modules/behavior/streak';
import { cn } from '@/lib/utils';

export interface StreakTrackerData {
  currentStreak: number;
  longestStreak: number;
  todayValid: boolean;
  todayStudied: boolean;
  todayPracticed: boolean;
  todayStudyCount: number;
  todayQualifiedCount: number;
  todayTargetForStreak: number;
  todayIsScheduledRest: boolean;
  achievedMilestones: number[];
  nextMilestone: number | null;
  activeLearningDays30d: number;
  totalStudiedDays90d: number;
  totalPracticedDays90d: number;
  totalBothDays90d: number;
  totalActiveDays90d: number;
  dailyHeatmap90d: HeatmapDay[];
}

export interface StreakTrackerPanelProps {
  streak: StreakTrackerData;
  onShare: () => void;
}

const KIND_LABELS: Record<HeatmapActivityKind, string> = {
  both: 'Estudado + Praticado',
  practiced: 'Praticado',
  studied: 'Estudado',
  partial: 'Parcial (abaixo da meta)',
  rest: 'Descanso programado',
  empty: 'Sem registro',
};

function formatDatePtBr(dateKey: string): string {
  const [y, m, d] = dateKey.split('-');
  if (!y || !m || !d) return dateKey;
  return `${d}/${m}/${y}`;
}

export function StreakTrackerPanel({
  streak,
  onShare,
}: StreakTrackerPanelProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(
    streak.dailyHeatmap90d.at(-1)?.date ?? null
  );

  const selectedDay =
    streak.dailyHeatmap90d.find((d) => d.date === selectedDate) ??
    streak.dailyHeatmap90d.at(-1) ??
    null;

  const milestonePct = streak.nextMilestone
    ? Math.min(
        100,
        Math.round((streak.currentStreak / Math.max(1, streak.nextMilestone)) * 100)
      )
    : 100;

  return (
    <section
      aria-label="Sequência de estudo e prática"
      className="border border-[var(--border)] border-l-[3px] border-l-[var(--accent)] bg-[var(--surface)] surface-panel p-5 space-y-5"
    >
      {/* Top header row */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[var(--accent)]" />
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent)]">
              Sequência de estudo e prática
            </p>
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-display text-4xl font-semibold tracking-tight tabular-nums leading-none">
              {streak.currentStreak}d
            </span>
            <span className="font-mono text-xs text-[var(--fg-muted)]">
              Recorde: {streak.longestStreak}d
              {streak.nextMilestone
                ? ` · Próximo marco: ${streak.nextMilestone}d`
                : ' · Todos os marcos alcançados'}
            </span>
          </div>
          {streak.nextMilestone && (
            <div className="max-w-xs pt-1">
              <Progress
                value={milestonePct}
                barClassName="bg-[var(--accent)]"
              />
            </div>
          )}
        </div>

        <Button type="button" variant="outline" size="sm" onClick={onShare}>
          <Share2 className="h-3.5 w-3.5" />
          Compartilhar streak
        </Button>
      </div>

      {/* Today status chips */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="flex items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface-elevated)]/40 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen
              className={cn(
                'h-4 w-4 shrink-0',
                streak.todayStudied
                  ? 'text-[var(--tactical)]'
                  : 'text-[var(--fg-muted)]'
              )}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold">Estudo hoje</p>
              <p className="text-[11px] text-[var(--fg-muted)] truncate">
                {streak.todayStudied
                  ? `${streak.todayStudyCount} ação(ões) de leitura ou resumo`
                  : 'Ler aula ou salvar resumo (≥30 palavras)'}
              </p>
            </div>
          </div>
          <Badge variant={streak.todayStudied ? 'tactical' : 'neutral'}>
            {streak.todayStudied ? 'Concluído' : 'Pendente'}
          </Badge>
        </div>

        <div className="flex items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface-elevated)]/40 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Target
              className={cn(
                'h-4 w-4 shrink-0',
                streak.todayPracticed
                  ? 'text-[var(--success)]'
                  : 'text-[var(--fg-muted)]'
              )}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold">Prática hoje</p>
              <p className="text-[11px] text-[var(--fg-muted)] truncate">
                {streak.todayPracticed
                  ? `${streak.todayQualifiedCount} questões qualificadas ou simulado`
                  : `${streak.todayQualifiedCount}/${streak.todayTargetForStreak} questões válidas (sem chutes)`}
              </p>
            </div>
          </div>
          <Badge variant={streak.todayPracticed ? 'success' : 'neutral'}>
            {streak.todayPracticed ? 'Concluído' : 'Pendente'}
          </Badge>
        </div>
      </div>

      {streak.todayIsScheduledRest && !streak.todayValid && (
        <p className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--tactical)]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Hoje é seu dia de descanso programado — sua sequência está protegida.
        </p>
      )}

      {/* 4 counters strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)] bg-[var(--bg)]/50">
        <div className="p-3.5 space-y-0.5">
          <p className="text-[11px] text-[var(--fg-muted)]">Estudados (90d)</p>
          <p className="font-mono text-xl font-semibold tabular-nums text-[var(--tactical)]">
            {streak.totalStudiedDays90d}d
          </p>
        </div>
        <div className="p-3.5 space-y-0.5">
          <p className="text-[11px] text-[var(--fg-muted)]">Praticados (90d)</p>
          <p className="font-mono text-xl font-semibold tabular-nums text-[var(--success)]">
            {streak.totalPracticedDays90d}d
          </p>
        </div>
        <div className="p-3.5 space-y-0.5">
          <p className="text-[11px] text-[var(--fg-muted)]">Estudo + Prática (90d)</p>
          <p className="font-mono text-xl font-semibold tabular-nums text-[var(--accent)]">
            {streak.totalBothDays90d}d
          </p>
        </div>
        <div className="p-3.5 space-y-0.5">
          <p className="text-[11px] text-[var(--fg-muted)]">Dias ativos (30d)</p>
          <p className="font-mono text-xl font-semibold tabular-nums">
            {streak.activeLearningDays30d}d
          </p>
        </div>
      </div>

      {/* Interactive 90-day heatmap */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            Mapa dos últimos 90 dias
          </p>
          {selectedDay && (
            <p className="font-mono text-[11px] text-[var(--fg-muted)]">
              <strong className="text-[var(--fg)]">
                {formatDatePtBr(selectedDay.date)}
              </strong>{' '}
              · {KIND_LABELS[selectedDay.activityKind]} · {selectedDay.studyCount}{' '}
              estudo(s) · {selectedDay.qualifiedCount} qualificadas
            </p>
          )}
        </div>

        <div
          className="grid grid-cols-[repeat(15,minmax(0,1fr))] sm:grid-cols-[repeat(18,minmax(0,1fr))] lg:grid-cols-[repeat(30,minmax(0,1fr))] gap-1 p-3 border border-[var(--border)] bg-[var(--bg)]"
          aria-label="Calendário interativo de 90 dias"
        >
          {streak.dailyHeatmap90d.map((d) => {
            const isSelected = selectedDay?.date === d.date;
            return (
              <button
                key={d.date}
                type="button"
                aria-label={`${formatDatePtBr(d.date)}: ${KIND_LABELS[d.activityKind]}`}
                title={`${formatDatePtBr(d.date)}: ${KIND_LABELS[d.activityKind]} · ${d.studyCount} estudo(s), ${d.qualifiedCount} qualificadas`}
                onClick={() => setSelectedDate(d.date)}
                className={cn(
                  'h-4 w-full rounded-[1px] border cursor-pointer transition-transform focus:outline-none',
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
                            : 'bg-[var(--surface)] border-[var(--border)]',
                  isSelected && 'ring-1 ring-[var(--fg)] ring-offset-1 ring-offset-[var(--bg)]'
                )}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-[var(--accent)] inline-block" /> Estudo + Prática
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
      </div>
    </section>
  );
}
