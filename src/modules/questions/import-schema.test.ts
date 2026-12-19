import { describe, expect, it } from 'vitest';
import { questionImportBundleSchema } from './import-schema';

describe('questionImportBundleSchema', () => {
  it('rejeita gabarito apontando para alternativa inexistente', () => {
    const parsed = questionImportBundleSchema.safeParse({
      source: {
        originType: 'official',
        title: 'Prova Teste',
        validationLevel: 'A',
      },
      questions: [
        {
          externalCode: 'TEST-01',
          subjectSlug: 'lingua-portuguesa',
          skillCodes: ['PORT-CONC-01'],
          stem: 'Enunciado válido de teste.',
          objectiveExplanation: 'Explicação objetiva de teste.',
          options: [
            { letter: 'A', text: 'Alt A' },
            { letter: 'B', text: 'Alt B' },
          ],
          answerKey: {
            status: 'definitive',
            correctLetter: 'E',
          },
        },
      ],
    });

    expect(parsed.success).toBe(false);
  });

  it('aceita questão anulada sem correctLetter', () => {
    const parsed = questionImportBundleSchema.safeParse({
      source: {
        originType: 'official',
        title: 'Prova Oficial',
        validationLevel: 'A',
      },
      questions: [
        {
          externalCode: 'TEST-02',
          subjectSlug: 'direito-penal',
          skillCodes: ['DPEN-CRIM-01'],
          stem: 'Questão posteriormente anulada pela banca.',
          objectiveExplanation: 'Anulada por duplicidade de gabarito.',
          options: [
            { letter: 'A', text: 'Alt A' },
            { letter: 'B', text: 'Alt B' },
          ],
          answerKey: {
            status: 'annulled_award_all',
            correctLetter: null,
          },
        },
      ],
    });

    expect(parsed.success).toBe(true);
  });
});
