import { describe, expect, it } from 'vitest';
import {
  REPORT_CATEGORIES,
  createQuestionReportSchema,
  updateQuestionReportSchema,
} from './report-schema';

describe('question report schemas', () => {
  it('aceita reporte válido com descrição opcional e faz trim', () => {
    const parsed = createQuestionReportSchema.parse({
      questionVersionId: '550e8400-e29b-41d4-a716-446655440000',
      category: REPORT_CATEGORIES[0],
      description: '  Alternativa C parece contradizer o art. 5º.  ',
    });

    expect(parsed.category).toBe('gabarito');
    expect(parsed.description).toBe(
      'Alternativa C parece contradizer o art. 5º.'
    );
  });

  it('rejeita UUID inválido ou categoria desconhecida', () => {
    expect(() =>
      createQuestionReportSchema.parse({
        questionVersionId: 'nao-uuid',
        category: 'gabarito',
      })
    ).toThrow();

    expect(() =>
      createQuestionReportSchema.parse({
        questionVersionId: '550e8400-e29b-41d4-a716-446655440000',
        category: 'invalida',
      })
    ).toThrow();
  });

  it('valida atualização de status e limite de nota de resolução', () => {
    const ok = updateQuestionReportSchema.parse({
      status: 'resolved',
      resolutionNotes: '  Gabarito retificado para B.  ',
    });
    expect(ok.status).toBe('resolved');
    expect(ok.resolutionNotes).toBe('Gabarito retificado para B.');

    expect(() =>
      updateQuestionReportSchema.parse({
        status: 'pending',
      })
    ).toThrow();

    expect(() =>
      updateQuestionReportSchema.parse({
        status: 'dismissed',
        resolutionNotes: 'a'.repeat(1001),
      })
    ).toThrow();
  });
});
