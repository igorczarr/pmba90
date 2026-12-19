import { describe, expect, it } from 'vitest';
import {
  extractYouTubeVideoId,
  sanitizeExternalUrl,
  studyUnitSeedSchema,
} from './study-unit-schema';

describe('study-unit-schema', () => {
  it('extracts YouTube video IDs only from direct watch/short/embed URLs', () => {
    expect(
      extractYouTubeVideoId('https://www.youtube.com/watch?v=GXyFAA5GZuU&utm_source=chatgpt.com')
    ).toBe('GXyFAA5GZuU');
    expect(extractYouTubeVideoId('https://youtu.be/_Ow2shmCMQ4')).toBe('_Ow2shmCMQ4');
    expect(
      extractYouTubeVideoId('https://www.youtube.com/results?search_query=pmba+historia')
    ).toBeNull();
    expect(
      extractYouTubeVideoId('https://www.jurisway.org.br/videos/video.asp?idmodelo=38867')
    ).toBeNull();
  });

  it('sanitizes utm tracking params', () => {
    expect(
      sanitizeExternalUrl('https://www.youtube.com/watch?v=9fQ2CydZ4js&utm_source=chatgpt.com')
    ).toBe('https://www.youtube.com/watch?v=9fQ2CydZ4js');
  });

  it('rejects shallow lesson content below pedagogical floor', () => {
    const parsed = studyUnitSeedSchema.safeParse({
      code: 'UNIT-TEST-01',
      slug: 'unit-test-01',
      subjectSlug: 'lingua-portuguesa',
      title: 'Unidade Curta Inválida',
      contentArea: 'Interpretação',
      subcontent: 'Inferência',
      curriculumScope: 'nucleo_comum_regional',
      priority: 'high',
      sourceRefs: [{ sourceSlug: 'edital-pmba-2022-saeb-05-pdf', title: 'Edital PMBA' }],
      lessonMarkdown: 'Resumo muito curto.',
      concepts: [],
      rulesAndExceptions: [],
      examples: [],
      commonTraps: [],
      summarySchema: 'Curto.',
      activeRecallPrompts: [],
      progressiveExercises: [],
      masteryCriteria: {
        minUnseenQuestions: 5,
        minReliableAccuracy: 0.75,
        requiresNote: true,
        targetDescription: 'Atingir 75% em 5 inéditas com resumo salvo.',
      },
      licenseNote: 'Conteúdo próprio PMBA 90.',
    });
    expect(parsed.success).toBe(false);
  });
});
