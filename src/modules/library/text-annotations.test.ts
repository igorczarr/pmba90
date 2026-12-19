import { describe, expect, it } from 'vitest';
import {
  buildAnnotatedSegments,
  parseInlineMarkdown,
  parseMarkdownBlocks,
  resolveAnnotationRange,
} from './text-annotations';

describe('text-annotations', () => {
  it('strips inline markdown while preserving bold and italic style runs', () => {
    const parsed = parseInlineMarkdown('A **PMBA** atua com *legalidade* plena.');
    expect(parsed.plainText).toBe('A PMBA atua com legalidade plena.');
    expect(parsed.styleRuns).toEqual([
      { start: 2, end: 6, bold: true, italic: false },
      { start: 16, end: 26, bold: false, italic: true },
    ]);
  });

  it('merges overlapping highlight and underline spans accurately', () => {
    const segments = buildAnnotatedSegments(
      'Segurança pública é **dever do Estado** e direito de todos.',
      [
        {
          id: 'a1',
          blockId: 'lesson-0',
          kind: 'highlight',
          color: 'amber',
          startOffset: 0,
          endOffset: 25,
          selectedText: 'Segurança pública é dever',
          commentText: null,
        },
        {
          id: 'a2',
          blockId: 'lesson-0',
          kind: 'underline',
          color: 'crimson',
          startOffset: 20,
          endOffset: 35,
          selectedText: 'dever do Estado',
          commentText: null,
        },
      ]
    );

    const overlap = segments.find((s) => s.text === 'dever');
    expect(overlap).toBeDefined();
    expect(overlap?.bold).toBe(true);
    expect(overlap?.highlightColor).toBe('amber');
    expect(overlap?.underlineColor).toBe('crimson');
    expect(overlap?.annotationIds).toEqual(['a1', 'a2']);
  });

  it('falls back to selectedText search when offsets drift', () => {
    const range = resolveAnnotationRange('Novo prefixo: Polícia Militar da Bahia.', {
      startOffset: 0,
      endOffset: 10,
      selectedText: 'Polícia Militar',
    });
    expect(range).toEqual({ start: 14, end: 29 });
  });

  it('generates deterministic block IDs for headings, paragraphs, and lists', () => {
    const blocks = parseMarkdownBlocks('## Título\n\nParágrafo um.\n\n- Item A\n- Item B');
    expect(blocks[0]).toMatchObject({ type: 'h3', blockId: 'lesson-0' });
    expect(blocks[1]).toMatchObject({ type: 'p', blockId: 'lesson-1' });
    expect(blocks[2]).toMatchObject({
      type: 'list',
      blockId: 'lesson-2',
      items: [
        { blockId: 'lesson-2-0', rawText: 'Item A' },
        { blockId: 'lesson-2-1', rawText: 'Item B' },
      ],
    });
  });
});
