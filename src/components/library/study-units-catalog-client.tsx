'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, FileText, Search, Video, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { SCOPE_LABELS, UNIT_STATUS_META } from './library-labels';

export interface StudyUnitCatalogItem {
  id: string;
  code: string;
  slug: string;
  subjectName: string;
  subjectSlug: string;
  skillCode: string | null;
  title: string;
  contentArea: string;
  curriculumScope: string;
  priority: string;
  estimatedMinutes: number;
  status: string;
  videosCount: number;
  totalVideoResourcesCount: number;
  noteWordCount: number;
  hasLessonRead: boolean;
}

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'not_started', label: 'Não iniciada' },
  { value: 'in_progress', label: 'Em progresso' },
  { value: 'studied', label: 'Estudada' },
  { value: 'validated', label: 'Validada' },
] as const;

export function StudyUnitsCatalogClient({
  units,
  primaryUnitSlug,
}: {
  units: StudyUnitCatalogItem[];
  primaryUnitSlug: string | null;
}) {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const subjects = useMemo(
    () =>
      Array.from(
        new Map(units.map((u) => [u.subjectSlug, u.subjectName])).entries()
      ).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')),
    [units]
  );

  const normalizedQuery = query.trim().toLowerCase();
  const hasFilters = Boolean(normalizedQuery || subjectFilter || statusFilter);

  const filtered = useMemo(() => {
    return units.filter((u) => {
      if (subjectFilter && u.subjectSlug !== subjectFilter) return false;
      if (statusFilter && u.status !== statusFilter) return false;
      if (normalizedQuery) {
        const haystack = `${u.title} ${u.contentArea} ${u.subjectName} ${u.skillCode ?? ''} ${u.code}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [units, subjectFilter, statusFilter, normalizedQuery]);

  function clearFilters() {
    setQuery('');
    setSubjectFilter('');
    setStatusFilter('');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[210px] max-w-sm">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar unidade, tema ou código..."
            aria-label="Buscar unidade, tema ou código"
            className="h-9 w-full rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Filtrar por disciplina"
          className="h-9 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--fg)]"
        >
          <option value="">Todas as disciplinas</option>
          {subjects.map(([slug, name]) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por status"
          className="h-9 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--fg)]"
        >
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex h-9 items-center gap-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Limpar
          </button>
        )}

        <span className="font-mono tabular-nums text-xs text-[var(--fg-muted)] ml-auto">
          {filtered.length} de {units.length} unidades
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[var(--fg)]">
            Nenhuma unidade encontrada com os filtros atuais.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition-colors"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((u) => {
            const st = UNIT_STATUS_META[u.status] ?? {
              label: u.status,
              variant: 'neutral' as const,
            };
            const isToday = u.slug === primaryUnitSlug;
            const videoLabel =
              u.videosCount > 0
                ? String(u.videosCount)
                : u.totalVideoResourcesCount > 0
                  ? 'Busca'
                  : '0';

            return (
              <Link
                key={u.id}
                href={`/estudar/${u.slug}`}
                className="group rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-4 flex flex-col justify-between gap-3 hover:border-[var(--accent)] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent)]">
                      {u.subjectName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isToday && (
                        <Badge variant="accent" className="text-[10px]">
                          Hoje
                        </Badge>
                      )}
                      <Badge variant={st.variant} className="text-[10px]">
                        {st.label}
                      </Badge>
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                    {u.title}
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)] line-clamp-2">
                    {u.contentArea}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--fg-muted)]">
                  <span>{SCOPE_LABELS[u.curriculumScope] ?? u.curriculumScope}</span>
                  <span className="inline-flex items-center gap-2.5 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3 w-3" />
                      {u.hasLessonRead ? 'Lida' : `${u.estimatedMinutes}m`}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Video className="h-3 w-3" />
                      {videoLabel}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {u.noteWordCount}p
                    </span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
