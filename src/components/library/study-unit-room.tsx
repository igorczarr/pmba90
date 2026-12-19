'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen, Video } from 'lucide-react';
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
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="space-y-1.5">
          <Link
            href="/estudar"
            className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para Cronograma & Aulas
          </Link>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent)]">
              {unit.code} · {unit.subjectName}
            </span>
            <Badge variant="neutral" className="text-[10px]">
              {SCOPE_LABELS[unit.curriculumScope] ?? unit.curriculumScope}
            </Badge>
            <Badge variant={statusMeta.variant} className="text-[10px]">
              {statusMeta.label}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{unit.title}</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {unit.contentArea} — {unit.subcontent}
          </p>
        </div>

        <Button asChild size="sm">
          <Link href={questionsHref}>
            Resolver 10 questões desta unidade
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </header>

      {/* Widescreen 12-column split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel">
          <div className="flex border-b border-[var(--border)]">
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

        <aside className="xl:col-span-5 xl:sticky xl:top-20 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-5">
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
