export type AnnotationKind = 'highlight' | 'underline' | 'pin' | 'comment';
export type AnnotationColor = 'amber' | 'olive' | 'crimson';

export interface TextAnnotationSpan {
  id: string;
  blockId: string;
  kind: AnnotationKind;
  color: AnnotationColor;
  startOffset: number;
  endOffset: number;
  selectedText: string;
  commentText: string | null;
}

export interface StyleRun {
  start: number;
  end: number;
  bold: boolean;
  italic: boolean;
}

export interface AnnotatedSegment {
  text: string;
  start: number;
  end: number;
  bold: boolean;
  italic: boolean;
  highlightColor: AnnotationColor | null;
  underlineColor: AnnotationColor | null;
  pinColor: AnnotationColor | null;
  commentColor: AnnotationColor | null;
  annotationIds: string[];
}

export type ParsedMarkdownBlock =
  | { type: 'h3'; blockId: string; rawText: string }
  | { type: 'h4'; blockId: string; rawText: string }
  | { type: 'p'; blockId: string; rawText: string }
  | { type: 'list'; blockId: string; items: Array<{ blockId: string; rawText: string }> };

/**
 * Strips simple inline Markdown (**bold**, *italic*) into plain text and style runs.
 * Keeps character offsets strictly aligned with DOM textContent inside each block.
 */
export function parseInlineMarkdown(raw: string): {
  plainText: string;
  styleRuns: StyleRun[];
} {
  const parts = raw.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  let plainText = '';
  const styleRuns: StyleRun[] = [];

  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      const start = plainText.length;
      plainText += inner;
      styleRuns.push({ start, end: plainText.length, bold: true, italic: false });
    } else if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      const inner = part.slice(1, -1);
      const start = plainText.length;
      plainText += inner;
      styleRuns.push({ start, end: plainText.length, bold: false, italic: true });
    } else {
      plainText += part;
    }
  }

  return { plainText, styleRuns };
}

/**
 * Deterministically parses lesson Markdown into blocks with stable `blockId` values.
 */
export function parseMarkdownBlocks(markdown: string): ParsedMarkdownBlock[] {
  const rawBlocks = markdown.split(/\n{2,}/).filter(Boolean);
  const result: ParsedMarkdownBlock[] = [];

  rawBlocks.forEach((rawBlock, idx) => {
    const block = rawBlock.trim();
    if (!block) return;
    if (block.startsWith('## ')) {
      result.push({ type: 'h3', blockId: `lesson-${idx}`, rawText: block.slice(3) });
      return;
    }
    if (block.startsWith('### ')) {
      result.push({ type: 'h4', blockId: `lesson-${idx}`, rawText: block.slice(4) });
      return;
    }
    const lines = block.split('\n');
    if (
      lines.every((l) => l.trim().startsWith('- ') || /^\d+\.\s/.test(l.trim()))
    ) {
      result.push({
        type: 'list',
        blockId: `lesson-${idx}`,
        items: lines.map((line, lIdx) => ({
          blockId: `lesson-${idx}-${lIdx}`,
          rawText: line.trim().replace(/^-\s+/, '').replace(/^\d+\.\s+/, ''),
        })),
      });
      return;
    }
    result.push({
      type: 'p',
      blockId: `lesson-${idx}`,
      rawText: block.replace(/\n/g, ' '),
    });
  });

  return result;
}

/**
 * Validates saved offsets against current plainText, falling back to selectedText search
 * if the lesson text receives minor edits later.
 */
export function resolveAnnotationRange(
  plainText: string,
  ann: Pick<TextAnnotationSpan, 'startOffset' | 'endOffset' | 'selectedText'>
): { start: number; end: number } | null {
  const len = plainText.length;
  if (len === 0) return null;

  const s = Math.max(0, Math.min(len, ann.startOffset));
  const e = Math.max(0, Math.min(len, ann.endOffset));

  if (e > s) {
    const slice = plainText.slice(s, e);
    if (!ann.selectedText || slice === ann.selectedText) {
      return { start: s, end: e };
    }
  }

  if (ann.selectedText && ann.selectedText.trim().length > 0) {
    const found = plainText.indexOf(ann.selectedText);
    if (found >= 0) {
      return { start: found, end: found + ann.selectedText.length };
    }
    const trimmed = ann.selectedText.trim();
    const foundTrimmed = plainText.indexOf(trimmed);
    if (foundTrimmed >= 0) {
      return { start: foundTrimmed, end: foundTrimmed + trimmed.length };
    }
  }

  return null;
}

/**
 * Splits a block of inline Markdown into atomic render segments carrying both
 * Markdown emphasis and all overlapping user annotations.
 */
export function buildAnnotatedSegments(
  rawMarkdown: string,
  annotations: TextAnnotationSpan[]
): AnnotatedSegment[] {
  const { plainText, styleRuns } = parseInlineMarkdown(rawMarkdown);
  if (plainText.length === 0) return [];

  const boundaries = new Set<number>([0, plainText.length]);
  for (const run of styleRuns) {
    boundaries.add(run.start);
    boundaries.add(run.end);
  }

  const resolvedAnns: Array<{
    ann: TextAnnotationSpan;
    start: number;
    end: number;
  }> = [];

  for (const ann of annotations) {
    const range = resolveAnnotationRange(plainText, ann);
    if (!range) continue;
    boundaries.add(range.start);
    boundaries.add(range.end);
    resolvedAnns.push({ ann, start: range.start, end: range.end });
  }

  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b);
  const segments: AnnotatedSegment[] = [];

  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i]!;
    const end = sortedPoints[i + 1]!;
    if (end <= start) continue;

    let bold = false;
    let italic = false;
    for (const run of styleRuns) {
      if (run.start <= start && run.end >= end) {
        if (run.bold) bold = true;
        if (run.italic) italic = true;
      }
    }

    let highlightColor: AnnotationColor | null = null;
    let underlineColor: AnnotationColor | null = null;
    let pinColor: AnnotationColor | null = null;
    let commentColor: AnnotationColor | null = null;
    const annotationIds: string[] = [];

    for (const r of resolvedAnns) {
      if (r.start <= start && r.end >= end) {
        annotationIds.push(r.ann.id);
        if (r.ann.kind === 'highlight') highlightColor = r.ann.color;
        else if (r.ann.kind === 'underline') underlineColor = r.ann.color;
        else if (r.ann.kind === 'pin') pinColor = r.ann.color;
        else if (r.ann.kind === 'comment') commentColor = r.ann.color;
      }
    }

    segments.push({
      text: plainText.slice(start, end),
      start,
      end,
      bold,
      italic,
      highlightColor,
      underlineColor,
      pinColor,
      commentColor,
      annotationIds,
    });
  }

  return segments;
}
