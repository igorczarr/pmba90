'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Pause,
  Play,
  Save,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { VideoLessonDTO } from '@/modules/library/library-queries';
import { cn } from '@/lib/utils';
import { LESSON_TYPE_LABELS, formatMinutesLabel } from './library-labels';

export function VideoPlayerPanel({
  videos,
  onProgressSaved,
}: {
  videos: VideoLessonDTO[];
  onProgressSaved?: (videoId: string, watchedSeconds: number, completed: boolean) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(videos[0]?.id ?? '');
  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [localStats, setLocalStats] = useState<
    Record<string, { watchedSeconds: number; completed: boolean }>
  >(() =>
    Object.fromEntries(
      videos.map((v) => [
        v.id,
        { watchedSeconds: v.watchedSeconds, completed: v.completed },
      ])
    )
  );

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  if (videos.length === 0) {
    return (
      <div className="rounded-[4px] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 text-sm text-[var(--fg-muted)]">
        Nenhuma videoaula vinculada diretamente a esta unidade ainda. Consulte a
        biblioteca completa em /estudar/videos.
      </div>
    );
  }

  const active = videos.find((v) => v.id === selectedId) ?? videos[0]!;
  const stats = localStats[active.id] ?? {
    watchedSeconds: active.watchedSeconds,
    completed: active.completed,
  };

  async function persistProgress(markCompleted: boolean) {
    setSaving(true);
    setStatusMessage(null);
    const delta = sessionSeconds > 0 ? sessionSeconds : markCompleted ? 60 : 0;
    try {
      const res = await fetch(`/api/v1/library/videos/${active.id}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          watchedSecondsDelta: delta,
          completed: markCompleted,
        }),
      });
      if (!res.ok) {
        setStatusMessage('Falha ao registrar tempo assistido.');
        return;
      }
      const data = (await res.json()) as {
        watchedSeconds: number;
        completed: boolean;
      };
      setLocalStats((prev) => ({
        ...prev,
        [active.id]: {
          watchedSeconds: data.watchedSeconds,
          completed: data.completed,
        },
      }));
      setSessionSeconds(0);
      setTimerRunning(false);
      setStatusMessage(
        markCompleted
          ? 'Tempo registrado. Lembre-se: vídeo assistido não substitui resumo e questões inéditas.'
          : 'Tempo assistido salvo.'
      );
      onProgressSaved?.(active.id, data.watchedSeconds, data.completed);
    } finally {
      setSaving(false);
    }
  }

  function handleSelectVideo(id: string) {
    setSelectedId(id);
    setTimerRunning(false);
    setSessionSeconds(0);
    setStatusMessage(null);
  }

  return (
    <div className="space-y-4">
      {/* Legal check warning */}
      {active.requiresLegalCheck && (
        <div className="flex items-start gap-2 rounded-[4px] border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3 py-2 text-xs text-[var(--fg)]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)] mt-0.5" />
          <span>
            Aula de Direito/Legislação: compare sempre com a redação vigente da
            norma na aba <strong>Material Escrito</strong> e nas fontes oficiais.
          </span>
        </div>
      )}

      {/* Player area */}
      {active.youtubeVideoId ? (
        <div className="aspect-video w-full overflow-hidden rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg)]">
          <iframe
            key={active.youtubeVideoId}
            src={`https://www.youtube-nocookie.com/embed/${active.youtubeVideoId}`}
            title={active.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      ) : (
        <div className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant="neutral">
              {LESSON_TYPE_LABELS[active.lessonType] ?? active.lessonType}
            </Badge>
            <span className="text-xs text-[var(--fg-muted)]">
              {active.channelName}
            </span>
          </div>
          <p className="text-sm font-semibold text-[var(--fg)]">{active.title}</p>
          {active.notes && (
            <p className="text-xs text-[var(--fg-muted)]">{active.notes}</p>
          )}
          <Button asChild size="sm" variant="default">
            <a href={active.videoUrl} target="_blank" rel="noopener noreferrer">
              Abrir recurso externo
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      )}

      {/* Timer & honest tracking bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-b border-[var(--border)] py-3">
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-[var(--fg)]">
            Registrado: <span className="font-mono">{formatMinutesLabel(stats.watchedSeconds)}</span>
            {sessionSeconds > 0 && (
              <span className="font-mono text-[var(--accent)]">
                {' '}
                (+{formatMinutesLabel(sessionSeconds)} nesta sessão)
              </span>
            )}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Assistir registra tempo, mas o domínio exige resumo + questões inéditas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setTimerRunning((r) => !r)}
          >
            {timerRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pausar timer
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Contar tempo
              </>
            )}
          </Button>
          {sessionSeconds > 0 && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={() => void persistProgress(false)}
            >
              <Save className="h-3.5 w-3.5" />
              Salvar tempo
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant={stats.completed ? 'outline' : 'default'}
            disabled={saving}
            onClick={() => void persistProgress(true)}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {stats.completed ? 'Assistida' : 'Marcar assistida'}
          </Button>
        </div>
      </div>

      {statusMessage && (
        <p className="text-xs text-[var(--fg-muted)]">{statusMessage}</p>
      )}

      {/* Playlist selector */}
      {videos.length > 1 && (
        <div className="space-y-1.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Aulas desta unidade ({videos.length})
          </p>
          <ul className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px]">
            {videos.map((v) => {
              const vs = localStats[v.id];
              const isSelected = v.id === active.id;
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectVideo(v.id)}
                    className={cn(
                      'w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[var(--surface-elevated)] text-[var(--fg)]'
                        : 'hover:bg-[var(--surface-elevated)]/60 text-[var(--fg-muted)]'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate text-[var(--fg)]">
                        {v.title}
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)] truncate">
                        {v.instructor} · {LESSON_TYPE_LABELS[v.lessonType] ?? v.lessonType}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {vs?.completed && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                      )}
                      <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                        {v.youtubeVideoId ? 'Embed' : 'Link'}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
