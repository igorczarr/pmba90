'use client';

import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  Play,
  Repeat2,
  RotateCcw,
  Share2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  AccuracyAnalysisPanel,
  StudySuggestionsPanel,
} from '@/components/behavior/daily-briefing-panel';
import { RankInsignia } from '@/components/behavior/rank-insignia';
import { RegionTargetSelector } from '@/components/behavior/region-target-selector';
import { ShareCardModal } from '@/components/behavior/share-card-modal';
import type { RegionOptionDTO } from '@/modules/behavior/regional-queries';
import type {
  CandidateGender,
  CompetitionModality,
} from '@/modules/behavior/regional-readiness';
import type { ShareCardPayload } from '@/lib/share-card-text';
import type { HeatmapActivityKind } from '@/modules/behavior/streak';
import type { DailyBriefingDTO } from '@/modules/behavior/daily-briefing';
import type { MissionBlockSpec } from '@/db/schema';
import { cn } from '@/lib/utils';

export interface CommandCenterProps {
  userName: string;
  initialData: {
    dailyBriefing: DailyBriefingDTO;
    dailyIndicators: {
      study: { current: number; target: number; pct: number };
      precision: {
        current: number;
        target: number;
        accuracyPct: number | null;
        pct: number;
      };
      retention: {
        current: number;
        target: number;
        pending: number;
        pct: number;
      };
    };
    streak: {
      currentStreak: number;
      longestStreak: number;
      todayValid: boolean;
      todayStudied: boolean;
      todayPracticed: boolean;
      todayStudyCount: number;
      todayQualifiedCount: number;
      todayTargetForStreak: number;
      todayIsScheduledRest: boolean;
      nextMilestone: number | null;
      activeLearningDays30d: number;
      totalStudiedDays90d: number;
      totalPracticedDays90d: number;
      totalBothDays90d: number;
      recentDays14d: Array<{ date: string; activityKind: HeatmapActivityKind }>;
    };
    gamification: {
      totalXp: number;
      level: { level: number; code: string; name: string; corps: string };
      nextLevel: { level: number; code: string; name: string; corps: string } | null;
      xpProgressPct: number;
    };
    readiness: {
      score: number;
      projectedExamScore: number | null;
    };
    regionalSummary: {
      isConfigured: boolean;
      regionCode: string;
      regionName: string;
      gender: CandidateGender;
      modality: CompetitionModality;
      verdictCode: string;
      verdictLabel: string;
      projectedObjectiveScore: number | null;
      calibratedObjectiveCutoff: number;
      tacticalTargetScore: number;
      gapToCutoff: number | null;
      cohortMode: 'historical_only' | 'hybrid_calibrated';
      cohortSampleSize: number;
    };
    availableRegions: RegionOptionDTO[];
    recommendation: {
      id: string;
      durationMinutes: number;
      totalQuestions: number;
      blocks: MissionBlockSpec[];
      rationale: string;
      alternative: {
        durationMinutes: number;
        blocks: MissionBlockSpec[];
        rationale: string;
      };
    };
    activeMissions: Array<{
      id: string;
      scope: string;
      title: string;
      description: string;
      currentCount: number;
      targetCount: number;
      xpReward: number;
      status: string;
    }>;
    prioritySkills: Array<{
      skillId: string;
      skillCode: string;
      skillName: string;
      subjectName: string;
      state: string;
      reliableAccuracy: number | null;
      sampleCurrent: number;
      sampleTarget: number;
    }>;
    totalResponses: number;
    reliableUnseenAccuracy: number | null;
    pendingReviewsToday: number;
  };
}

const WINDOWS = [5, 10, 20, 40] as const;

export function CommandCenter({
  userName,
  initialData,
}: CommandCenterProps) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [selectedMinutes, setSelectedMinutes] = useState<number>(
    initialData.recommendation.durationMinutes
  );
  const [useAlternative, setUseAlternative] = useState(false);
  const [loadingWindow, setLoadingWindow] = useState(false);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);

  async function handleSelectWindow(minutes: number) {
    setSelectedMinutes(minutes);
    setUseAlternative(false);
    setLoadingWindow(true);
    try {
      const res = await fetch(`/api/v1/behavior/command-center?minutes=${minutes}`);
      if (res.ok) {
        const next = (await res.json()) as CommandCenterProps['initialData'];
        setData(next);
      }
    } finally {
      setLoadingWindow(false);
    }
  }

  async function handleToggleAlternative() {
    if (!useAlternative && data.recommendation.id) {
      void fetch(
        `/api/v1/behavior/recommendations/${data.recommendation.id}/respond`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ outcome: 'skipped' }),
        }
      );
    }
    setUseAlternative((v) => !v);
  }

  function handleStartMission() {
    if (data.recommendation.id) {
      router.push(
        `/resolver?mode=mission&recommendationId=${data.recommendation.id}`
      );
      return;
    }
    router.push('/resolver');
  }

  const activeBlocks = useAlternative
    ? data.recommendation.alternative.blocks
    : data.recommendation.blocks;
  const activeRationale = useAlternative
    ? data.recommendation.alternative.rationale
    : data.recommendation.rationale;

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
            PMBA 90 · Soldado
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Plano de hoje, {userName.split(' ')[0]}
          </h1>
          <p
            aria-label="Frase do dia"
            className="text-sm text-[var(--fg-muted)] leading-snug max-w-2xl"
          >
            “{data.dailyBriefing.quote.text}”{' '}
            <span className="font-mono text-[11px] text-[var(--tactical)] whitespace-nowrap">
              — {data.dailyBriefing.quote.reference}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href="/hoje">
              <CalendarCheck2 className="h-3.5 w-3.5" />
              Estudo do Dia
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href="/revisoes">
              <RotateCcw className="h-3.5 w-3.5" />
              Revisões · {data.pendingReviewsToday}
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/desempenho">
              Desempenho
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </header>

      {!data.regionalSummary.isConfigured && data.availableRegions.length > 0 ? (
        <RegionTargetSelector
          regions={data.availableRegions}
          initialRegionCode={null}
          initialGender={null}
          initialModality={null}
          variant="banner"
        />
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border)] border-l-4 border-l-[var(--accent)] bg-[var(--surface)] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent-ink)]">
              {data.regionalSummary.regionCode} · {data.regionalSummary.regionName}
            </span>
            <span className="font-semibold text-[var(--fg)]">
              {data.regionalSummary.verdictLabel}
            </span>
            <span className="font-mono text-[var(--fg-muted)] tabular-nums">
              Proj.:{' '}
              {data.regionalSummary.projectedObjectiveScore !== null
                ? `${data.regionalSummary.projectedObjectiveScore.toFixed(1)}`
                : '—'}{' '}
              vs corte {data.regionalSummary.calibratedObjectiveCutoff.toFixed(1)} pts
            </span>
          </div>
          <Link
            href="/desempenho"
            className="inline-flex items-center gap-1 font-medium text-[var(--accent-ink)] hover:underline"
          >
            Ver plano de pontos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {/* 4 KPI strip */}
      <section
        aria-label="Indicadores principais"
        className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] bg-[var(--surface)] surface-panel divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]"
      >
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Sequência</p>
            <button
              type="button"
              aria-label="Compartilhar sequência"
              title="Compartilhar sequência"
              onClick={() =>
                setSharePayload({
                  kind: 'streak',
                  userName,
                  currentStreak: data.streak.currentStreak,
                  longestStreak: data.streak.longestStreak,
                  totalStudiedDays90d: data.streak.totalStudiedDays90d,
                  totalPracticedDays90d: data.streak.totalPracticedDays90d,
                  totalBothDays90d: data.streak.totalBothDays90d,
                  activeLearningDays30d: data.streak.activeLearningDays30d,
                  todayStudied: data.streak.todayStudied,
                  todayPracticed: data.streak.todayPracticed,
                  rankName: data.gamification.level.name,
                  rankCode: data.gamification.level.code,
                  recentDays: data.streak.recentDays14d,
                })
              }
              className="p-1 -m-1 rounded-[2px] text-[var(--fg-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-elevated)] cursor-pointer transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums">
            {data.streak.currentStreak}d
            {data.streak.todayIsScheduledRest && !data.streak.todayValid && (
              <span className="ml-2 font-sans text-[11px] font-normal text-[var(--tactical)]">
                descanso
              </span>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span
              className={cn(
                'rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] leading-none',
                data.streak.todayStudied
                  ? 'border-[var(--tactical)] bg-[var(--tactical)]/15 text-[var(--tactical)]'
                  : 'border-[var(--border)] text-[var(--fg-muted)]'
              )}
            >
              Estudo {data.streak.todayStudied ? '✓' : '·'}
            </span>
            <span
              className={cn(
                'rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] leading-none',
                data.streak.todayPracticed
                  ? 'border-[var(--success)] bg-[var(--success)]/15 text-[var(--success)]'
                  : 'border-[var(--border)] text-[var(--fg-muted)]'
              )}
            >
              Prática{' '}
              {data.streak.todayPracticed
                ? '✓'
                : `${data.streak.todayQualifiedCount}/${data.streak.todayTargetForStreak}`}
            </span>
          </div>
          <p className="font-mono text-[10px] text-[var(--fg-muted)] tabular-nums">
            90d: {data.streak.totalStudiedDays90d}d estud. · {data.streak.totalPracticedDays90d}d prat.
          </p>
        </div>
        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-[11px] font-medium text-[var(--fg-muted)]">Precisão real</p>
          <p className="font-mono text-2xl font-semibold tracking-tight">
            {data.reliableUnseenAccuracy !== null
              ? `${Math.round(data.reliableUnseenAccuracy * 100)}%`
              : '—'}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">Sem chutes</p>
        </div>
        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-[11px] font-medium text-[var(--fg-muted)]">Prontidão</p>
          <p className="font-mono text-2xl font-semibold tracking-tight text-[var(--accent)]">
            {data.readiness.score}/100
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">Meta: 82 pontos</p>
        </div>
        <div className="p-4 sm:p-5 flex items-center gap-3.5">
          <RankInsignia
            level={data.gamification.level.level}
            size="md"
            active
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-[var(--fg-muted)]">Patente</p>
              <button
                type="button"
                aria-label="Compartilhar patente"
                title="Compartilhar patente"
                onClick={() =>
                  setSharePayload({
                    kind: 'rank',
                    userName,
                    level: data.gamification.level.level,
                    code: data.gamification.level.code,
                    name: data.gamification.level.name,
                    corps: data.gamification.level.corps,
                    totalXp: data.gamification.totalXp,
                    currentStreak: data.streak.currentStreak,
                    nextRankName: data.gamification.nextLevel?.name ?? null,
                  })
                }
                className="p-1 -m-1 rounded-[2px] text-[var(--fg-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-elevated)] cursor-pointer transition-colors"
              >
                <Share2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 leading-tight">
              <p className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--fg)]">
                {data.gamification.level.name}
              </p>
              <span className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[var(--fg-muted)]">
                {data.gamification.level.code}
              </span>
            </div>
            <p className="font-mono text-[11px] text-[var(--fg-muted)]">
              {data.gamification.totalXp} XP
              {data.gamification.nextLevel
                ? ` · Próxima: ${data.gamification.nextLevel.name}`
                : ''}
            </p>
          </div>
        </div>
      </section>

      {/* Main 12-column cockpit */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left column (7/12): Action, study suggestions, priority skills */}
        <div className="xl:col-span-7 space-y-6">
          <section className="border border-[var(--border)] border-l-[3px] border-l-[var(--accent)] bg-[var(--surface)] surface-elevated p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
              <div className="space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent)]">
                  Ordem do dia
                </p>
                <h2 className="text-lg font-semibold tracking-tight">
                  {useAlternative
                    ? `Missão alternativa · ${selectedMinutes} min`
                    : `Missão de hoje · ${selectedMinutes} min`}
                </h2>
              </div>

              <div className="flex items-center gap-1" role="group" aria-label="Duração da missão">
                {WINDOWS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={loadingWindow}
                    onClick={() => void handleSelectWindow(m)}
                    className={cn(
                      'rounded-[2px] border px-2.5 py-1 font-mono text-xs font-medium cursor-pointer transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px',
                      selectedMinutes === m
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)]'
                    )}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <ul className="divide-y divide-[var(--border)]">
              {activeBlocks.map((b) => (
                <li
                  key={b.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">{b.label}</p>
                    <p className="text-xs text-[var(--fg-muted)]">{b.reason}</p>
                  </div>
                  <span className="font-mono text-xs text-[var(--fg-muted)] shrink-0">
                    {b.questionCount}q · {b.durationMinutes} min
                  </span>
                </li>
              ))}
            </ul>

            <p className="border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-muted)] leading-relaxed">
              <span className="font-semibold text-[var(--fg)]">Por que essa missão? </span>
              {activeRationale}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="button" onClick={handleStartMission} disabled={loadingWindow}>
                <Play className="h-4 w-4" />
                {loadingWindow ? 'Recalculando...' : 'Iniciar missão'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleToggleAlternative()}
              >
                <Repeat2 className="h-3.5 w-3.5" />
                {useAlternative ? 'Voltar à recomendada' : 'Ver alternativa'}
              </Button>
              <Button asChild variant="ghost" size="sm" className="ml-auto">
                <Link href="/resolver">Abrir filtros livres</Link>
              </Button>
            </div>
          </section>

          <StudySuggestionsPanel
            studySuggestions={data.dailyBriefing.studySuggestions}
          />

          <section className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
              <h2 className="text-sm font-semibold tracking-tight">
                Foco de competências
              </h2>
              <Link
                href="/desempenho"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Mapa completo
              </Link>
            </div>
            {data.prioritySkills.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)] py-2">
                Conclua sua primeira missão acima para mapear suas habilidades prioritárias.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {data.prioritySkills.map((sk) => (
                  <li
                    key={sk.skillId}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold mr-2">
                        {sk.skillCode}
                      </span>
                      <span className="font-medium">{sk.skillName}</span>
                      <span className="ml-1.5 text-[var(--fg-muted)]">
                        · {sk.subjectName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono">
                        {sk.reliableAccuracy !== null
                          ? `${Math.round(sk.reliableAccuracy * 100)}%`
                          : '—'}{' '}
                        · {sk.sampleCurrent}/{sk.sampleTarget}q
                      </span>
                      <Badge
                        variant={
                          sk.state === 'dominada' || sk.state === 'consolidada'
                            ? 'success'
                            : sk.state === 'critica'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {sk.state.replace('_', ' ')}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right column (5/12): Daily targets, accuracy analysis, active missions */}
        <div className="xl:col-span-5 space-y-6">
          <section
            aria-label="Metas de hoje"
            className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-4"
          >
            <div className="space-y-1 border-b border-[var(--border)] pb-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
                Ritmo diário
              </p>
              <h2 className="text-base font-semibold tracking-tight">
                Metas de hoje
              </h2>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--fg)]">Estudo diário</span>
                  <span className="font-mono text-[var(--fg-muted)]">
                    {data.dailyIndicators.study.current}/{data.dailyIndicators.study.target} min
                  </span>
                </div>
                <Progress value={data.dailyIndicators.study.pct} />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--fg)]">Precisão inédita</span>
                  <span className="font-mono text-[var(--fg-muted)]">
                    {data.dailyIndicators.precision.current}/{data.dailyIndicators.precision.target}q
                    {data.dailyIndicators.precision.accuracyPct !== null
                      ? ` · ${data.dailyIndicators.precision.accuracyPct}%`
                      : ''}
                  </span>
                </div>
                <Progress
                  value={data.dailyIndicators.precision.pct}
                  barClassName="bg-[var(--tactical)]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--fg)]">Revisões de hoje</span>
                  <span className="font-mono text-[var(--fg-muted)]">
                    {data.dailyIndicators.retention.pending === 0
                      ? 'Em dia'
                      : `${data.dailyIndicators.retention.current}/${data.dailyIndicators.retention.target}`}
                  </span>
                </div>
                <Progress
                  value={data.dailyIndicators.retention.pct}
                  barClassName="bg-[var(--success)]"
                />
              </div>
            </div>
          </section>

          <AccuracyAnalysisPanel
            accuracyAnalysis={data.dailyBriefing.accuracyAnalysis}
          />

          <section className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
              <h2 className="text-sm font-semibold tracking-tight">
                Missões em andamento
              </h2>
              <Link
                href="/missoes"
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Ver todas
              </Link>
            </div>
            <ul className="divide-y divide-[var(--border)]">
              {data.activeMissions.map((m) => {
                const pct = Math.min(
                  100,
                  Math.round((m.currentCount / Math.max(1, m.targetCount)) * 100)
                );
                return (
                  <li key={m.id} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium">{m.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[var(--fg-muted)]">
                          {m.currentCount}/{m.targetCount} · +{m.xpReward} XP
                        </span>
                        <button
                          type="button"
                          aria-label={`Compartilhar meta ${m.title}`}
                          title="Compartilhar meta"
                          onClick={() =>
                            setSharePayload({
                              kind: 'goal',
                              userName,
                              scopeLabel:
                                m.scope === 'daily'
                                  ? 'Diária'
                                  : m.scope === 'weekly'
                                    ? 'Semanal'
                                    : 'Domínio',
                              title: m.title,
                              description: m.description,
                              currentCount: m.currentCount,
                              targetCount: m.targetCount,
                              xpReward: m.xpReward,
                              completed: m.status === 'completed',
                              currentStreak: data.streak.currentStreak,
                            })
                          }
                          className="p-1 rounded-[2px] text-[var(--fg-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-elevated)] cursor-pointer transition-colors"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--fg-muted)]">{m.description}</p>
                    <Progress
                      value={pct}
                      barClassName={
                        m.status === 'completed'
                          ? 'bg-[var(--success)]'
                          : 'bg-[var(--accent)]'
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <ShareCardModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />
    </div>
  );
}
