'use client';

import { useRef, useState } from 'react';
import {
  Bookmark,
  Highlighter,
  MessageSquarePlus,
  Underline,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { StudyAnnotationDTO } from '@/modules/library/library-queries';
import {
  type AnnotationColor,
  type AnnotationKind,
  buildAnnotatedSegments,
  parseInlineMarkdown,
  parseMarkdownBlocks,
} from '@/modules/library/text-annotations';
import { cn } from '@/lib/utils';
import {
  ANNOTATION_COLORS,
  COMMENT_MARK_CLASS,
  HIGHLIGHT_BG_CLASS,
  PIN_LEFT_BORDER_CLASS,
  UNDERLINE_CLASS,
} from './annotation-styles';

interface PendingSelection {
  blockId: string;
  startOffset: number;
  endOffset: number;
  selectedText: string;
  mode: 'menu' | 'comment';
}

function getBlockOffsets(
  blockEl: HTMLElement,
  range: Range
): { startOffset: number; endOffset: number; selectedText: string } | null {
  if (
    !blockEl.contains(range.startContainer) ||
    !blockEl.contains(range.endContainer)
  ) {
    return null;
  }
  const preRange = range.cloneRange();
  preRange.selectNodeContents(blockEl);
  preRange.setEnd(range.startContainer, range.startOffset);
  const startOffset = preRange.toString().length;
  const selectedText = range.toString();
  if (!selectedText.trim()) return null;
  const endOffset = startOffset + selectedText.length;
  return { startOffset, endOffset, selectedText };
}

function AnnotatedTextRun({
  rawText,
  blockId,
  annotations,
  onClickAnnotationId,
}: {
  rawText: string;
  blockId: string;
  annotations: StudyAnnotationDTO[];
  onClickAnnotationId: (id: string) => void;
}) {
  const blockAnns = annotations.filter((a) => a.blockId === blockId);
  const segments = buildAnnotatedSegments(rawText, blockAnns);

  return (
    <>
      {segments.map((seg, idx) => {
        const hasMark = seg.annotationIds.length > 0;
        const className = cn(
          seg.bold && 'font-semibold text-[var(--fg)]',
          seg.italic && 'italic',
          seg.highlightColor && HIGHLIGHT_BG_CLASS[seg.highlightColor],
          seg.underlineColor && UNDERLINE_CLASS[seg.underlineColor],
          seg.commentColor && COMMENT_MARK_CLASS[seg.commentColor],
          hasMark && 'cursor-pointer'
        );
        if (!hasMark) {
          return (
            <span key={idx} className={className}>
              {seg.text}
            </span>
          );
        }
        return (
          <mark
            key={idx}
            role="button"
            tabIndex={0}
            title="Clique para ver/editar esta marcação"
            onClick={(e) => {
              e.stopPropagation();
              onClickAnnotationId(seg.annotationIds[seg.annotationIds.length - 1]!);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClickAnnotationId(seg.annotationIds[seg.annotationIds.length - 1]!);
              }
            }}
            className={cn('bg-transparent text-inherit', className)}
          >
            {seg.text}
          </mark>
        );
      })}
    </>
  );
}

export function AnnotatedLessonBlocks({
  markdown,
  summarySchema,
  annotations,
  activeColor,
  onChangeColor,
  focusedBlockId,
  onCreateAnnotation,
  onSelectAnnotationId,
}: {
  markdown: string;
  summarySchema: string;
  annotations: StudyAnnotationDTO[];
  activeColor: AnnotationColor;
  onChangeColor: (color: AnnotationColor) => void;
  focusedBlockId: string | null;
  onCreateAnnotation: (input: {
    blockId: string;
    kind: AnnotationKind;
    color: AnnotationColor;
    startOffset: number;
    endOffset: number;
    selectedText: string;
    commentText?: string | null;
  }) => Promise<void>;
  onSelectAnnotationId: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<PendingSelection | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const blocks = parseMarkdownBlocks(markdown);

  function captureSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const startNode =
      range.startContainer.nodeType === Node.ELEMENT_NODE
        ? (range.startContainer as HTMLElement)
        : range.startContainer.parentElement;
    const blockEl = startNode?.closest('[data-block-id]') as HTMLElement | null;
    if (!blockEl || !containerRef.current?.contains(blockEl)) return;
    const blockId = blockEl.dataset.blockId;
    if (!blockId) return;
    const offsets = getBlockOffsets(blockEl, range);
    if (!offsets) return;
    setSelection({
      blockId,
      ...offsets,
      mode: 'menu',
    });
    setCommentDraft('');
  }

  async function commitSelection(kind: AnnotationKind, commentText?: string | null) {
    if (!selection) return;
    setSaving(true);
    try {
      await onCreateAnnotation({
        blockId: selection.blockId,
        kind,
        color: activeColor,
        startOffset: selection.startOffset,
        endOffset: selection.endOffset,
        selectedText: selection.selectedText,
        commentText: commentText ?? null,
      });
      setSelection(null);
      setCommentDraft('');
      window.getSelection()?.removeAllRanges();
    } finally {
      setSaving(false);
    }
  }

  async function quickPinBlock(blockId: string, rawText: string) {
    const { plainText } = parseInlineMarkdown(rawText);
    const excerpt = plainText.slice(0, Math.min(90, plainText.length));
    if (!excerpt) return;
    setSaving(true);
    try {
      await onCreateAnnotation({
        blockId,
        kind: 'pin',
        color: activeColor,
        startOffset: 0,
        endOffset: excerpt.length,
        selectedText: excerpt,
      });
    } finally {
      setSaving(false);
    }
  }

  function blockPinColor(blockId: string): AnnotationColor | null {
    const pin = annotations.find((a) => a.blockId === blockId && a.kind === 'pin');
    return pin ? pin.color : null;
  }

  return (
    <div ref={containerRef} className="space-y-4">
      {/* Compact sticky annotation toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--fg-muted)]">
          <span className="font-mono uppercase tracking-[0.06em] text-[var(--fg)]">
            Ferramentas de leitura
          </span>
          <span>· Selecione um trecho para grifar, sublinhar, marcar ou comentar</span>
        </div>
        <div className="flex items-center gap-1.5" role="group" aria-label="Cor da marcação">
          {ANNOTATION_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              title={`Cor: ${c.label}`}
              aria-label={`Cor ${c.label}`}
              aria-pressed={activeColor === c.id}
              onClick={() => onChangeColor(c.id)}
              className={cn(
                'h-5 w-5 rounded-full border transition-transform cursor-pointer',
                c.swatchClass,
                activeColor === c.id
                  ? 'border-[var(--fg)] scale-110'
                  : 'border-transparent opacity-70 hover:opacity-100'
              )}
            />
          ))}
        </div>
      </div>

      {/* Contextual action bar when text is selected */}
      {selection && (
        <div className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] surface-dock p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[var(--fg-muted)] truncate">
              Trecho:{' '}
              <span className="text-[var(--fg)] font-medium">
                “{selection.selectedText.slice(0, 72)}
                {selection.selectedText.length > 72 ? '…' : ''}”
              </span>
            </p>
            <button
              type="button"
              aria-label="Cancelar seleção"
              onClick={() => setSelection(null)}
              className="text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {selection.mode === 'menu' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={saving}
                onClick={() => void commitSelection('highlight')}
              >
                <Highlighter className="h-3.5 w-3.5" />
                Grifar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => void commitSelection('underline')}
              >
                <Underline className="h-3.5 w-3.5" />
                Sublinhar
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => void commitSelection('pin')}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Marcar ponto
              </Button>
              <Button
                type="button"
                size="sm"
                variant="default"
                disabled={saving}
                onClick={() =>
                  setSelection((prev) => (prev ? { ...prev, mode: 'comment' } : null))
                }
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Comentar
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Digite sua observação, dúvida ou exemplo prático..."
                className="w-full rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg)] p-2 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                autoFocus
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={saving || !commentDraft.trim()}
                  onClick={() => void commitSelection('comment', commentDraft)}
                >
                  Salvar comentário
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setSelection((prev) => (prev ? { ...prev, mode: 'menu' } : null))
                  }
                >
                  Voltar
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Annotatable Lesson Markdown */}
      <div
        onMouseUp={captureSelection}
        onKeyUp={captureSelection}
        onTouchEnd={captureSelection}
        className="space-y-3.5 text-sm leading-relaxed text-[var(--fg)]"
      >
        {blocks.map((block) => {
          if (block.type === 'h3') {
            return (
              <h3
                key={block.blockId}
                data-block-id={block.blockId}
                id={`annot-${block.blockId}`}
                className={cn(
                  'pt-2 text-base font-semibold tracking-tight text-[var(--fg)] border-b border-[var(--border)] pb-1',
                  focusedBlockId === block.blockId && 'bg-[var(--accent)]/12 px-2 rounded-[2px]'
                )}
              >
                <AnnotatedTextRun
                  rawText={block.rawText}
                  blockId={block.blockId}
                  annotations={annotations}
                  onClickAnnotationId={onSelectAnnotationId}
                />
              </h3>
            );
          }
          if (block.type === 'h4') {
            return (
              <h4
                key={block.blockId}
                data-block-id={block.blockId}
                id={`annot-${block.blockId}`}
                className="text-sm font-semibold text-[var(--accent)]"
              >
                <AnnotatedTextRun
                  rawText={block.rawText}
                  blockId={block.blockId}
                  annotations={annotations}
                  onClickAnnotationId={onSelectAnnotationId}
                />
              </h4>
            );
          }
          if (block.type === 'list') {
            return (
              <ul key={block.blockId} className="space-y-1.5 pl-4 list-disc text-[var(--fg)]">
                {block.items.map((item) => {
                  const pColor = blockPinColor(item.blockId);
                  return (
                    <li
                      key={item.blockId}
                      id={`annot-${item.blockId}`}
                      className={cn(
                        'group relative pr-6 rounded-[2px] transition-colors',
                        pColor && PIN_LEFT_BORDER_CLASS[pColor],
                        focusedBlockId === item.blockId && 'bg-[var(--accent)]/12'
                      )}
                    >
                      <span data-block-id={item.blockId}>
                        <AnnotatedTextRun
                          rawText={item.rawText}
                          blockId={item.blockId}
                          annotations={annotations}
                          onClickAnnotationId={onSelectAnnotationId}
                        />
                      </span>
                      <button
                        type="button"
                        aria-label="Marcar este item"
                        title="Marcar este ponto"
                        onClick={() => void quickPinBlock(item.blockId, item.rawText)}
                        className="absolute right-0 top-0.5 opacity-0 group-hover:opacity-100 focus:opacity-100 text-[var(--fg-muted)] hover:text-[var(--accent)] transition-opacity cursor-pointer"
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            );
          }

          const pColor = blockPinColor(block.blockId);
          return (
            <div
              key={block.blockId}
              id={`annot-${block.blockId}`}
              className={cn(
                'group relative pr-7 rounded-[2px] transition-colors',
                pColor && PIN_LEFT_BORDER_CLASS[pColor],
                focusedBlockId === block.blockId && 'bg-[var(--accent)]/12 px-2 py-1'
              )}
            >
              <p data-block-id={block.blockId}>
                <AnnotatedTextRun
                  rawText={block.rawText}
                  blockId={block.blockId}
                  annotations={annotations}
                  onClickAnnotationId={onSelectAnnotationId}
                />
              </p>
              <button
                type="button"
                aria-label="Marcar este parágrafo"
                title="Marcar ponto neste parágrafo"
                onClick={() => void quickPinBlock(block.blockId, block.rawText)}
                className="absolute right-0 top-0.5 opacity-0 group-hover:opacity-100 focus:opacity-100 text-[var(--fg-muted)] hover:text-[var(--accent)] transition-opacity cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}

        {/* Annotatable summary schema */}
        <div
          id="annot-summary"
          className={cn(
            'group relative rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3.5 pr-9',
            blockPinColor('summary') && PIN_LEFT_BORDER_CLASS[blockPinColor('summary')!],
            focusedBlockId === 'summary' && 'ring-1 ring-[var(--accent)]'
          )}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent)] mb-1">
            Síntese de bolso
          </p>
          <p
            data-block-id="summary"
            className="text-xs font-medium leading-relaxed text-[var(--fg)]"
          >
            <AnnotatedTextRun
              rawText={summarySchema}
              blockId="summary"
              annotations={annotations}
              onClickAnnotationId={onSelectAnnotationId}
            />
          </p>
          <button
            type="button"
            aria-label="Marcar síntese"
            title="Marcar síntese de bolso"
            onClick={() => void quickPinBlock('summary', summarySchema)}
            className="absolute right-2.5 top-3 opacity-0 group-hover:opacity-100 focus:opacity-100 text-[var(--fg-muted)] hover:text-[var(--accent)] transition-opacity cursor-pointer"
          >
            <Bookmark className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
