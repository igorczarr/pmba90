'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { LESSON_TYPE_LABELS, formatMinutesLabel } from './library-labels';

interface VideoRow {
  id: string;
  slug: string;
  title: string;
  subjectName: string;
  subjectSlug: string;
  unitSlug: string | null;
  unitTitle: string | null;
  lessonType: string;
  instructor: string;
  channelName: string;
  videoUrl: string;
  youtubeVideoId: string | null;
  priority: string;
  requiresLegalCheck: boolean;
  notes: string | null;
  watchedSeconds: number;
  completed: boolean;
}

interface ChannelRow {
  id: string;
  slug: string;
  name: string;
  channelUrl: string;
  specialty: string;
  priority: string;
}

export function VideoLibraryClient({
  videos,
  channels,
}: {
  videos: VideoRow[];
  channels: ChannelRow[];
}) {
  const [subjectFilter, setSubjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const subjects = Array.from(
    new Map(videos.map((v) => [v.subjectSlug, v.subjectName])).entries()
  );

  const filtered = videos.filter((v) => {
    if (subjectFilter && v.subjectSlug !== subjectFilter) return false;
    if (priorityFilter && v.priority !== priorityFilter) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Filtrar por disciplina"
          className="h-9 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs"
        >
          <option value="">Todas as disciplinas</option>
          {subjects.map(([slug, name]) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filtrar por prioridade"
          className="h-9 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs"
        >
          <option value="">Todas as prioridades</option>
          <option value="high">Prioritário</option>
          <option value="medium">Complementar</option>
          <option value="low">Acervo adicional</option>
        </select>

        <span className="font-mono text-xs text-[var(--fg-muted)] ml-auto">
          {filtered.length} registro{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Table of videos */}
      <div className="overflow-x-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-elevated)] font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
              <th className="p-3">Aula</th>
              <th className="p-3">Disciplina</th>
              <th className="p-3">Tipo</th>
              <th className="p-3">Prioridade</th>
              <th className="p-3">Status</th>
              <th className="p-3">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {filtered.map((v) => (
              <tr key={v.id} className="align-top">
                <td className="p-3 space-y-1">
                  <p className="font-medium text-[var(--fg)]">{v.title}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    {v.instructor} · {v.channelName}
                  </p>
                  {v.requiresLegalCheck && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--warning)]">
                      <AlertTriangle className="h-3 w-3" />
                      Conferir legislação vigente
                    </span>
                  )}
                  {v.notes && (
                    <p className="text-[11px] text-[var(--fg-muted)] italic">{v.notes}</p>
                  )}
                </td>
                <td className="p-3 text-[var(--fg-muted)] whitespace-nowrap">
                  {v.subjectName}
                </td>
                <td className="p-3 whitespace-nowrap">
                  <Badge variant="neutral" className="text-[10px]">
                    {LESSON_TYPE_LABELS[v.lessonType] ?? v.lessonType}
                  </Badge>
                </td>
                <td className="p-3 whitespace-nowrap">
                  <Badge
                    variant={v.priority === 'high' ? 'accent' : 'neutral'}
                    className="text-[10px]"
                  >
                    {v.priority === 'high'
                      ? 'Alta'
                      : v.priority === 'medium'
                        ? 'Média'
                        : 'Acervo'}
                  </Badge>
                </td>
                <td className="p-3 whitespace-nowrap font-mono text-[11px]">
                  {v.completed ? (
                    <span className="inline-flex items-center gap-1 text-[var(--success)]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {formatMinutesLabel(v.watchedSeconds)}
                    </span>
                  ) : v.watchedSeconds > 0 ? (
                    <span>{formatMinutesLabel(v.watchedSeconds)}</span>
                  ) : (
                    <span className="text-[var(--fg-muted)]">—</span>
                  )}
                </td>
                <td className="p-3 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {v.unitSlug && (
                      <Link
                        href={`/estudar/${v.unitSlug}`}
                        className="text-[var(--accent)] hover:underline"
                      >
                        Unidade
                      </Link>
                    )}
                    <a
                      href={v.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    >
                      Abrir
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Monitored channels */}
      <section className="space-y-3 border-t border-[var(--border)] pt-6">
        <h2 className="text-base font-semibold tracking-tight">
          Canais monitorados ({channels.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {channels.map((ch) => (
            <a
              key={ch.id}
              href={ch.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-4 space-y-1.5 hover:border-[var(--accent)] transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--fg)]">{ch.name}</p>
                <ExternalLink className="h-3.5 w-3.5 text-[var(--fg-muted)] shrink-0" />
              </div>
              <p className="text-xs text-[var(--fg-muted)]">{ch.specialty}</p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
