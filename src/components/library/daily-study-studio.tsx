'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Maximize2,
  RefreshCw,
  Video,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { TodayStudyPlanDTO } from '@/modules/library/library-queries';
import { cn } from '@/lib/utils';
import { SCOPE_LABELS, UNIT_STATUS_META } from './library-labels';
import { StudyNoteEditor } from './study-note-editor';
import { StudyUnitReader } from './study-unit-reader';
import { VideoPlayerPanel } from './video-player-panel';

type StudioTab = 'lesson' | 'video' | 'note' | 'questions';

export function DailyStudyStudio({
  initialPlan,
}: {
  initialPlan: TodayStudyPlanDTO;
}) {
  const [plan, setPlan] = useState(initialPlan);
  const [activeTab, setActiveTab] = useState<StudioTab>('lesson');
  const [switching, setSwitching] = useState(false);

  const unit = plan.primaryUnit;
  if (!unit) {
    return (
      <section className="rounded-none border border-[var(--border)] bg-[var(--surface)] surface-panel p-5">
        <p className="text-sm font-medium">Nenhuma unidade publicada disponível.</p>
        <p className="text-xs text-[var(--fg-muted)] mt-1">
          Execute a importação da biblioteca para carregar o cronograma diário.
        </p>
      </section>
    );
  }

  const statusMeta = UNIT_STATUS_META[unit.progress.status] ?? {
    label: unit.progress.status,
    variant: 'neutral' as const,
  };
  const directVideos = unit.videos.filter((v) => v.lessonType !== 'pesquisa_curada');
  const hasVideoProgress = unit.progress.videoWatchedSeconds > 0 || directVideos.some((v) => v.completed);
  const hasValidNote = Boolean(unit.progress.noteCompletedAt);
  const hasValidatedQuestions = unit.progress.status === 'validated';

  async function loadPlan(params: { unitSlug?: string; recalculate?: boolean }) {
    setSwitching(true);
    try {
      const qs = new URLSearchParams();
      if (params.unitSlug) qs.set('unitSlug', params.unitSlug);
      if (params.recalculate) qs.set('recalculate', '1');
      const res = await fetch(`/api/v1/library/today?${qs.toString()}`);
      if (res.ok) {
        const next = (await res.json()) as TodayStudyPlanDTO;
        setPlan(next);
        setActiveTab('lesson');
      }
    } finally {
      setSwitching(false);
    }
  }

  const tabs: Array<{
    id: StudioTab;
    label: string;
    icon: typeof BookOpen;
    done: boolean;
  }> = [
    {
      id: 'lesson',
      label: '1. Material Escrito',
      icon: BookOpen,
      done: Boolean(unit.progress.lessonReadAt),
    },
    {
      id: 'video',
      label: '2. Videoaula',
      icon: Video,
      done: hasVideoProgress,
    },
    {
      id: 'note',
      label: '3. Meu Resumo',
      icon: FileText,
      done: hasValidNote,
    },
    {
      id: 'questions',
      label: '4. Questões do Dia',
      icon: ClipboardCheck,
      done: hasValidatedQuestions,
    },
  ];

  const questionsHref = unit.skillId
    ? `/resolver?skillId=${encodeURIComponent(unit.skillId)}&autostart=1&limit=${Math.min(
        15,
        Math.max(5, plan.timeAllocation.questionsTarget)
      )}`
    : '/resolver?autostart=1';

  return (
    <section
      aria-label="Estudo de hoje"
      className="rounded-none border border-[var(--border-strong)] bg-[var(--surface)] surface-panel"
    >
      {/* Faixa HUD de abertura */}
      <div className="px-4 sm:px-5 py-2 border-b border-[var(--border)] bg-[var(--brand)] text-[#F1EFE7] flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.12em]">
        <span className="text-[#C5A462] font-bold">[ ESTUDO DO DIA // BRIEFING ]</span>
        <span className="hidden sm:inline text-[#B6C2CA]">{unit.code}</span>
        <span className="flex-1 h-px bg-[#3B596C]" />
        <span className="text-[#DCE4E9]">{unit.subjectName}</span>
      </div>

      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-[var(--border)] flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral" className="text-[10px]">
              {SCOPE_LABELS[unit.curriculumScope] ?? unit.curriculumScope}
            </Badge>
            <Badge variant={statusMeta.variant} className="text-[10px]">
              {statusMeta.label}
            </Badge>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-[var(--fg)]">
            {unit.title}
          </h2>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            {plan.rationale}{' '}
            <span className="font-mono text-[var(--fg)]">
              ({plan.timeAllocation.readingMinutes}m aula ·{' '}
              {plan.timeAllocation.videoMinutes}m vídeo ·{' '}
              {plan.timeAllocation.summaryMinutes}m resumo ·{' '}
              {plan.timeAllocation.questionsTarget} questões)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {plan.alternativeUnit && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={switching}
              onClick={() => void loadPlan({ unitSlug: plan.alternativeUnit?.slug })}
            >
              <RefreshCw className={cn('h-3.5 w-3.5', switching && 'animate-spin')} />
              Trocar matéria
            </Button>
          )}
          <Button asChild size="sm" variant="secondary">
            <Link href={`/estudar/${unit.slug}`}>
              <Maximize2 className="h-3.5 w-3.5" />
              Tela cheia
            </Link>
          </Button>
        </div>
      </div>

      {/* 4-step tabs */}
      <div
        role="tablist"
        aria-label="Etapas do estudo de hoje"
        className="grid grid-cols-2 lg:grid-cols-4 border-b border-[var(--border)] bg-[var(--surface-elevated)]/40"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center justify-center gap-2 px-3 py-3 text-xs font-medium border-b-2 transition-colors cursor-pointer',
                active
                  ? 'border-[var(--accent)] text-[var(--fg)] bg-[var(--surface)]'
                  : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              {tab.done ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)] shrink-0" />
              ) : (
                <Icon className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active tab body */}
      <div className="p-4 sm:p-5">
        {activeTab === 'lesson' && (
          <StudyUnitReader
            key={`reader-${unit.id}`}
            unit={unit}
            onMarkedRead={(nextStatus, lessonReadAt) => {
              setPlan((prev) =>
                prev.primaryUnit
                  ? {
                      ...prev,
                      primaryUnit: {
                        ...prev.primaryUnit,
                        progress: {
                          ...prev.primaryUnit.progress,
                          status: nextStatus as typeof prev.primaryUnit.progress.status,
                          lessonReadAt,
                        },
                      },
                    }
                  : prev
              );
            }}
          />
        )}

        {activeTab === 'video' && (
          <VideoPlayerPanel
            key={`video-${unit.id}`}
            videos={unit.videos}
            onProgressSaved={(_videoId, watchedSeconds, completed) => {
              setPlan((prev) =>
                prev.primaryUnit
                  ? {
                      ...prev,
                      primaryUnit: {
                        ...prev.primaryUnit,
                        progress: {
                          ...prev.primaryUnit.progress,
                          videoWatchedSeconds: Math.max(
                            prev.primaryUnit.progress.videoWatchedSeconds,
                            watchedSeconds
                          ),
                          videoCompletedAt: completed
                            ? (prev.primaryUnit.progress.videoCompletedAt ??
                              new Date().toISOString())
                            : prev.primaryUnit.progress.videoCompletedAt,
                        },
                      },
                    }
                  : prev
              );
            }}
          />
        )}

        {activeTab === 'note' && (
          <StudyNoteEditor
            key={`note-${unit.id}`}
            unit={unit}
            onSaved={({ status, noteValid }) => {
              setPlan((prev) =>
                prev.primaryUnit
                  ? {
                      ...prev,
                      primaryUnit: {
                        ...prev.primaryUnit,
                        progress: {
                          ...prev.primaryUnit.progress,
                          status: status as typeof prev.primaryUnit.progress.status,
                          noteCompletedAt: noteValid
                            ? new Date().toISOString()
                            : prev.primaryUnit.progress.noteCompletedAt,
                        },
                      },
                    }
                  : prev
              );
            }}
          />
        )}

        {activeTab === 'questions' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-[var(--border)] pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                  Questões inéditas disponíveis
                </p>
                <p className="text-2xl font-semibold font-mono tabular-nums mt-0.5">
                  {unit.skillStats.unseenAvailable}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                  Amostra confiável (sem chute)
                </p>
                <p className="text-2xl font-semibold font-mono tabular-nums mt-0.5">
                  {unit.skillStats.unseenReliableTotal}
                  <span className="text-sm font-normal text-[var(--fg-muted)]">
                    {' '}
                    / {unit.masteryCriteria.minUnseenQuestions}
                  </span>
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                  Precisão confiável atual
                </p>
                <p className="text-2xl font-semibold font-mono tabular-nums mt-0.5">
                  {unit.skillStats.reliableAccuracy !== null
                    ? `${Math.round(unit.skillStats.reliableAccuracy * 100)}%`
                    : '—'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <p className="text-sm font-medium text-[var(--fg)]">
                  Critério para validar esta unidade
                </p>
                <p className="text-xs text-[var(--fg-muted)]">
                  {unit.masteryCriteria.targetDescription}
                </p>
              </div>
              <Button asChild size="default">
                <Link href={questionsHref}>
                  Resolver {Math.min(15, Math.max(5, plan.timeAllocation.questionsTarget))}{' '}
                  questões inéditas
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {plan.upcomingQueue.length > 0 && (
              <div className="border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                    Próximos dias no cronograma adaptativo
                  </p>
                  <Link
                    href="/estudar"
                    className="text-xs text-[var(--accent)] hover:underline"
                  >
                    Ver trilha completa
                  </Link>
                </div>
                <ul className="divide-y divide-[var(--border)]">
                  {plan.upcomingQueue.slice(0, 3).map((item, idx) => (
                    <li
                      key={item.studyUnitId}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[var(--fg-muted)] mr-2">
                          D+{idx + 1}
                        </span>
                        <span className="font-medium text-[var(--fg)]">
                          {item.title}
                        </span>
                        <span className="text-[var(--fg-muted)]">
                          {' '}
                          · {item.subjectName}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[var(--fg-muted)] shrink-0">
                        {item.estimatedMinutes}m
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
