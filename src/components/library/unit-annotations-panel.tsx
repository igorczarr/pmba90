'use client';

import { useState } from 'react';
import {
  Bookmark,
  Check,
  MessageSquare,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { StudyAnnotationDTO } from '@/modules/library/library-queries';
import type { AnnotationKind } from '@/modules/library/text-annotations';
import { cn } from '@/lib/utils';
import {
  ANNOTATION_KIND_LABELS,
  COLOR_BADGE_VARIANT,
} from './annotation-styles';

type FilterKind = 'all' | AnnotationKind;

export function UnitAnnotationsPanel({
  annotations,
  activeAnnotationId,
  onSelectAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
}: {
  annotations: StudyAnnotationDTO[];
  activeAnnotationId: string | null;
  onSelectAnnotation: (ann: StudyAnnotationDTO) => void;
  onUpdateAnnotation: (
    id: string,
    patch: { commentText?: string | null }
  ) => Promise<void>;
  onDeleteAnnotation: (id: string) => Promise<void>;
}) {
  const [filter, setFilter] = useState<FilterKind>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftComment, setDraftComment] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered =
    filter === 'all'
      ? annotations
      : annotations.filter((a) => a.kind === filter);

  const counts = {
    all: annotations.length,
    highlight: annotations.filter((a) => a.kind === 'highlight').length,
    underline: annotations.filter((a) => a.kind === 'underline').length,
    pin: annotations.filter((a) => a.kind === 'pin').length,
    comment: annotations.filter((a) => a.kind === 'comment').length,
  };

  async function handleSaveEdit(id: string) {
    setBusyId(id);
    try {
      await onUpdateAnnotation(id, { commentText: draftComment });
      setEditingId(null);
      setDraftComment('');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await onDeleteAnnotation(id);
    } finally {
      setBusyId(null);
    }
  }

  const tabs: Array<{ id: FilterKind; label: string }> = [
    { id: 'all', label: `Todas (${counts.all})` },
    { id: 'highlight', label: `Grifos (${counts.highlight})` },
    { id: 'underline', label: `Sublinhados (${counts.underline})` },
    { id: 'pin', label: `Pontos (${counts.pin})` },
    { id: 'comment', label: `Comentários (${counts.comment})` },
  ];

  return (
    <section
      aria-label="Marcações e comentários desta aula"
      className="space-y-3 border-t border-[var(--border)] pt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
          Minhas marcações e comentários ({annotations.length})
        </h4>
        <div className="flex flex-wrap items-center gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={cn(
                'rounded-[2px] border px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer',
                filter === t.id
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-[var(--fg-muted)] py-2">
          {annotations.length === 0
            ? 'Selecione qualquer trecho do texto acima para grifar, sublinhar, marcar ponto ou comentar — ou clique no marcador lateral de um parágrafo.'
            : 'Nenhuma marcação neste filtro.'}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[var(--surface-elevated)]/40">
          {filtered.map((ann) => {
            const isEditing = editingId === ann.id;
            const isActive = activeAnnotationId === ann.id;
            return (
              <li
                key={ann.id}
                className={cn(
                  'p-3 space-y-2 transition-colors',
                  isActive && 'bg-[var(--accent)]/10'
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={COLOR_BADGE_VARIANT[ann.color]}
                      className="text-[10px]"
                    >
                      {ANNOTATION_KIND_LABELS[ann.kind]}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => onSelectAnnotation(ann)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      <Bookmark className="h-3 w-3" />
                      Ir ao ponto
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Editar comentário"
                      onClick={() => {
                        setEditingId(ann.id);
                        setDraftComment(ann.commentText ?? '');
                      }}
                      className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remover marcação"
                      disabled={busyId === ann.id}
                      onClick={() => void handleDelete(ann.id)}
                      className="p-1 text-[var(--fg-muted)] hover:text-[var(--danger)] cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <blockquote className="border-l-2 border-[var(--border-strong)] pl-2.5 text-xs text-[var(--fg)] line-clamp-3">
                  “{ann.selectedText}”
                </blockquote>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={draftComment}
                      onChange={(e) => setDraftComment(e.target.value)}
                      placeholder="Escreva uma observação ou dúvida sobre este trecho..."
                      className="w-full rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg)] p-2 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === ann.id}
                        onClick={() => void handleSaveEdit(ann.id)}
                      >
                        <Check className="h-3 w-3" />
                        Salvar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-3 w-3" />
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  ann.commentText && (
                    <p className="flex items-start gap-1.5 text-xs text-[var(--fg-muted)]">
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--accent)]" />
                      <span className="whitespace-pre-line">{ann.commentText}</span>
                    </p>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
