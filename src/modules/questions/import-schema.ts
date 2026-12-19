import { z } from 'zod';

export const originTypeSchema = z.enum([
  'official',
  'licensed',
  'user_archive',
  'ai_generated',
]);

export const validationLevelSchema = z.enum(['A', 'B', 'C']);

export const commandTypeSchema = z.enum([
  'correct',
  'incorrect',
  'except',
  'inference',
  'hypothetical_case',
  'association',
  'complete',
  'judge',
]);

export const questionStatusSchema = z.enum(['draft', 'published', 'archived']);

export const optionLetterSchema = z.enum(['A', 'B', 'C', 'D', 'E']);

export const answerKeyStatusSchema = z.enum([
  'preliminary',
  'definitive',
  'rectified',
  'annulled_award_all',
  'annulled_removed',
]);

export const importOptionSchema = z.object({
  letter: optionLetterSchema,
  text: z.string().min(1, 'Texto da alternativa é obrigatório.'),
  distractorAnalysis: z.string().optional(),
});

export const importAnswerKeySchema = z
  .object({
    status: answerKeyStatusSchema.default('definitive'),
    correctLetter: optionLetterSchema.nullable().optional(),
    officialReason: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    const isAnnulled =
      val.status === 'annulled_award_all' || val.status === 'annulled_removed';
    if (!isAnnulled && !val.correctLetter) {
      ctx.addIssue({
        code: 'custom',
        message: 'Questão não anulada exige correctLetter.',
        path: ['correctLetter'],
      });
    }
  });

export const importQuestionItemSchema = z
  .object({
    externalCode: z.string().min(3, 'externalCode obrigatório para idempotência.'),
    subjectSlug: z.string().min(2),
    skillCodes: z.array(z.string().min(2)).min(1, 'Informe pelo menos 1 skillCode.'),
    questionNumber: z.number().int().positive().optional(),
    questionType: z.string().min(2).default('conceitual'),
    commandType: commandTypeSchema.default('correct'),
    editorialDifficulty: z.number().int().min(1).max(5).default(3),
    expectedSeconds: z.number().int().min(15).max(1800).default(150),
    validationLevel: validationLevelSchema.optional(),
    status: questionStatusSchema.default('published'),
    contextText: z.string().nullable().optional(),
    stem: z.string().min(5, 'Enunciado deve ter pelo menos 5 caracteres.'),
    sourcePage: z.number().int().positive().nullable().optional(),
    objectiveExplanation: z
      .string()
      .min(5, 'Explicação objetiva é obrigatória para o modo pedagógico.'),
    deepExplanation: z.string().nullable().optional(),
    conceptualFoundation: z.string().nullable().optional(),
    legalFoundation: z.string().nullable().optional(),
    resolutionStrategy: z.string().nullable().optional(),
    trapAnalysis: z.string().nullable().optional(),
    options: z
      .array(importOptionSchema)
      .min(2, 'Mínimo 2 alternativas.')
      .max(5, 'Máximo 5 alternativas.'),
    answerKey: importAnswerKeySchema,
  })
  .superRefine((item, ctx) => {
    const seenLetters = new Set<string>();
    for (const opt of item.options) {
      if (seenLetters.has(opt.letter)) {
        ctx.addIssue({
          code: 'custom',
          message: `Letra duplicada nas alternativas: ${opt.letter}`,
          path: ['options'],
        });
      }
      seenLetters.add(opt.letter);
    }

    const isAnnulled =
      item.answerKey.status === 'annulled_award_all' ||
      item.answerKey.status === 'annulled_removed';

    if (
      !isAnnulled &&
      item.answerKey.correctLetter &&
      !seenLetters.has(item.answerKey.correctLetter)
    ) {
      ctx.addIssue({
        code: 'custom',
        message: `Gabarito '${item.answerKey.correctLetter}' não existe entre as alternativas informadas.`,
        path: ['answerKey', 'correctLetter'],
      });
    }
  });

export const questionImportBundleSchema = z.object({
  competitionVersionCode: z.string().default('SAEB-02-2022'),
  source: z.object({
    originType: originTypeSchema,
    title: z.string().min(3),
    boardName: z.string().nullable().optional(),
    examYear: z.number().int().min(1990).max(2100).nullable().optional(),
    documentFilename: z.string().nullable().optional(),
    sourceUrl: z.string().nullable().optional(),
    licenseNotes: z.string().nullable().optional(),
    validationLevel: validationLevelSchema.default('C'),
  }),
  questions: z.array(importQuestionItemSchema).min(1),
});

export type QuestionImportBundle = z.infer<typeof questionImportBundleSchema>;
export type ImportQuestionItem = z.infer<typeof importQuestionItemSchema>;
