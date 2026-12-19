'use client';

import { useState } from 'react';
import { ArrowRight, Play, Repeat2, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { MissionBlockSpec } from '@/db/schema';
import { cn } from '@/lib/utils';

export interface CommandCenterProps {
  userName: string;
  initialData: {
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
      todayQualifiedCount: number;
      todayTargetForStreak: number;
      todayIsScheduledRest: boolean;
      nextMilestone: number | null;
    };
    gamification: {
      totalXp: number;
      level: { level: number; name: string };
      nextLevel: { level: number; name: string } | null;
      xpProgressPct: number;
    };
    readiness: {
      score: number;
      projectedExamScore: number | null;
    };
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

export function CommandCenter({ userName, initialData }: CommandCenterProps) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [selectedMinutes, setSelectedMinutes] = useState<number>(
    initialData.recommendation.durationMinutes
  );
  const [useAlternative, setUseAlternative] = useState(false);
  const [loadingWindow, setLoadingWindow] = useState(false);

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
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-[var(--tactical)]">
            Central de comando · Soldado PMBA
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            Plano de hoje, {userName.split(' ')[0]}
          </h1>
          <p className="text-xs text-[var(--fg-muted)]">
            Onde você está, o que executar agora e como sua preparação está evoluindo.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/revisoes">
              <RotateCcw className="h-3.5 w-3.5" />
              Revisões ({data.pendingReviewsToday})
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/desempenho">
              Performance Center
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </header>

      {/* BLOCK 1: Onde você está */}
      <section aria-label="Situação atual" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--surface)]">
          <div className="p-4 space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--fg)]">Estudo diário</span>
              <span className="font-mono text-[var(--fg-muted)]">
                {data.dailyIndicators.study.current}/{data.dailyIndicators.study.target} min
              </span>
            </div>
            <Progress value={data.dailyIndicators.study.pct} />
          </div>

          <div className="p-4 space-y-2">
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

          <div className="p-4 space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--fg)]">Retenção FSRS</span>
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

        <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] pb-4">
          <div className="pr-4 py-1">
            <p className="text-[11px] text-[var(--fg-muted)]">Sequência válida</p>
            <p className="font-mono text-lg font-semibold">
              {data.streak.currentStreak}d
              {data.streak.todayIsScheduledRest && !data.streak.todayValid && (
                <span className="ml-2 font-sans text-[11px] font-normal text-[var(--tactical)]">
                  descanso programado
                </span>
              )}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">
              Hoje: {data.streak.todayQualifiedCount}/{data.streak.todayTargetForStreak} qualificadas
            </p>
          </div>
          <div className="sm:px-4 py-1">
            <p className="text-[11px] text-[var(--fg-muted)]">Precisão inédita geral</p>
            <p className="font-mono text-lg font-semibold">
              {data.reliableUnseenAccuracy !== null
                ? `${Math.round(data.reliableUnseenAccuracy * 100)}%`
                : '—'}
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">
              Exclui chutes (E9)
            </p>
          </div>
          <div className="pr-4 sm:px-4 py-1">
            <p className="text-[11px] text-[var(--fg-muted)]">Índice de prontidão</p>
            <p className="font-mono text-lg font-semibold text-[var(--accent)]">
              {data.readiness.score}/100
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">
              Meta tática: 82+ pts
            </p>
          </div>
          <div className="sm:pl-4 py-1">
            <p className="text-[11px] text-[var(--fg-muted)]">
              Nível {data.gamification.level.level} · {data.gamification.level.name}
            </p>
            <p className="font-mono text-lg font-semibold">
              {data.gamification.totalXp} XP
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">
              Participação (não é domínio)
            </p>
          </div>
        </div>
      </section>

      {/* BLOCK 2: O que fazer agora (Next Best Action) */}
      <section className="border border-[var(--border)] border-l-2 border-l-[var(--accent)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="space-y-0.5">
            <p className="font-mono text-xs text-[var(--accent)]">
              Próxima melhor ação · Next Best Action
            </p>
            <h2 className="text-base font-semibold tracking-tight">
              {useAlternative
                ? `Missão alternativa (${selectedMinutes} min)`
                : `Sua missão de hoje (${selectedMinutes} min)`}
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
                  'rounded-[2px] border px-2.5 py-1 font-mono text-xs font-medium cursor-pointer transition-colors',
                  selectedMinutes === m
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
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

      {/* BLOCK 3: Como está evoluindo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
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
          <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
            {data.activeMissions.map((m) => {
              const pct = Math.min(
                100,
                Math.round((m.currentCount / Math.max(1, m.targetCount)) * 100)
              );
              return (
                <li key={m.id} className="py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium">{m.title}</span>
                    <span className="font-mono text-[var(--fg-muted)]">
                      {m.currentCount}/{m.targetCount} · +{m.xpReward} XP
                    </span>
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

        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
            <h2 className="text-sm font-semibold tracking-tight">
              Foco de competências
            </h2>
            <Link
              href="/desempenho"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Heatmap completo
            </Link>
          </div>
          {data.prioritySkills.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)] py-3">
              Conclua sua primeira missão acima para mapear suas habilidades prioritárias.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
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
                      ({sk.sampleCurrent}/{sk.sampleTarget})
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
    </div>
  );
}
