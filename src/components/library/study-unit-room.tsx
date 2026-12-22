'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen, Printer, Video } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { StudyUnitFullDTO } from '@/modules/library/library-queries';
import { cn } from '@/lib/utils';
import { SCOPE_LABELS, UNIT_STATUS_META } from './library-labels';
import { StudyNoteEditor } from './study-note-editor';
import { StudyUnitReader } from './study-unit-reader';
import { VideoPlayerPanel } from './video-player-panel';

export function StudyUnitRoom({ initialUnit }: { initialUnit: StudyUnitFullDTO }) {
  const [unit, setUnit] = useState(initialUnit);
  const [leftTab, setLeftTab] = useState<'lesson' | 'video'>('lesson');

  const statusMeta = UNIT_STATUS_META[unit.progress.status] ?? {
    label: unit.progress.status,
    variant: 'neutral' as const,
  };
  const questionsHref = unit.skillId
    ? `/resolver?skillId=${encodeURIComponent(unit.skillId)}&autostart=1&limit=10`
    : '/resolver?autostart=1';

  return (
    <div className="space-y-6 animate-enter">
      {/* Banner Operacional da Unidade */}
      <header className="space-y-3">
        <Link
          href="/estudar"
          className="no-print inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Cronograma &amp; Aulas
        </Link>

        <div className="tac-discipline-banner p-5 sm:p-6 space-y-3">
          <div className="tac-hud text-[#B6C2CA]">
            <span className="text-[#C5A462] font-bold">[ {unit.code} ]</span>
            <span>{unit.subjectName}</span>
            <span className="flex-1 h-px bg-[#3B596C]" />
            <span className="hidden sm:inline text-[#DCE4E9]">
              {unit.estimatedMinutes} min · {unit.skillStats.unseenAvailable} inéditas
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block border border-[#C5A462]/50 bg-[#0E1B24] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#C5A462] tac-tag">
                  {SCOPE_LABELS[unit.curriculumScope] ?? unit.curriculumScope}
                </span>
                <Badge variant={statusMeta.variant} className="text-[10px]">
                  {statusMeta.label}
                </Badge>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#F1EFE7] leading-tight">
                {unit.title}
              </h1>
              <p className="text-sm text-[#DCE4E9]">
                {unit.contentArea} — {unit.subcontent}
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-[#C5A462]/60 text-[#F1EFE7] hover:bg-[#0E1B24]"
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir / PDF
              </Button>
              <Button asChild size="sm">
                <Link href={questionsHref}>
                  Resolver 10 questões desta unidade
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Widescreen 12-column split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 rounded-none border border-[var(--border)] bg-[var(--surface)] surface-panel">
          <div className="no-print flex border-b border-[var(--border)]">
            <button
              type="button"
              onClick={() => setLeftTab('lesson')}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors cursor-pointer',
                leftTab === 'lesson'
                  ? 'border-[var(--accent)] text-[var(--fg)]'
                  : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Material Escrito
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('video')}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors cursor-pointer',
                leftTab === 'video'
                  ? 'border-[var(--accent)] text-[var(--fg)]'
                  : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              <Video className="h-3.5 w-3.5" />
              Videoaulas ({unit.videos.length})
            </button>
          </div>
          <div className="p-5">
            {leftTab === 'lesson' ? (
              <StudyUnitReader
                key={`room-reader-${unit.id}`}
                unit={unit}
                onMarkedRead={(nextStatus, lessonReadAt) =>
                  setUnit((prev) => ({
                    ...prev,
                    progress: {
                      ...prev.progress,
                      status: nextStatus as typeof prev.progress.status,
                      lessonReadAt,
                    },
                  }))
                }
              />
            ) : (
              <VideoPlayerPanel key={`room-video-${unit.id}`} videos={unit.videos} />
            )}
          </div>
        </section>

        <aside className="no-print xl:col-span-5 xl:sticky xl:top-20 rounded-none border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent)]">
              Caderno & Fixação
            </p>
            <h2 className="text-base font-semibold mt-0.5">
              Meu resumo e recuperação ativa
            </h2>
          </div>

          <StudyNoteEditor
            key={`room-note-${unit.id}`}
            unit={unit}
            onSaved={({ status, noteValid }) =>
              setUnit((prev) => ({
                ...prev,
                progress: {
                  ...prev.progress,
                  status: status as typeof prev.progress.status,
                  noteCompletedAt: noteValid
                    ? new Date().toISOString()
                    : prev.progress.noteCompletedAt,
                },
              }))
            }
          />

          <div className="border-t border-[var(--border)] pt-4 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              Validação em questões inéditas
            </p>
            <p className="text-xs text-[var(--fg-muted)]">
              Amostra confiável:{' '}
              <span className="font-mono text-[var(--fg)]">
                {unit.skillStats.unseenReliableTotal}/{unit.masteryCriteria.minUnseenQuestions}
              </span>{' '}
              · Precisão:{' '}
              <span className="font-mono text-[var(--fg)]">
                {unit.skillStats.reliableAccuracy !== null
                  ? `${Math.round(unit.skillStats.reliableAccuracy * 100)}%`
                  : '—'}
              </span>{' '}
              · Inéditas no banco:{' '}
              <span className="font-mono text-[var(--fg)]">
                {unit.skillStats.unseenAvailable}
              </span>
            </p>
            <Button asChild size="sm" variant="secondary" className="w-full">
              <Link href={questionsHref}>
                Treinar questões desta unidade
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
