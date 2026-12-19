import { z } from 'zod';

export const curriculumScopeSchema = z.enum([
  'especifico_pmba',
  'nucleo_comum_regional',
  'complementar',
  'atualidades',
  'repertorio_redacao',
  'formacao_profissional',
]);

export const sourceAcquisitionStatusSchema = z.enum([
  'acquired',
  'metadata_only',
  'manual_required',
  'unavailable',
]);

export const studyPrioritySchema = z.enum(['high', 'medium', 'low']);

export const videoLessonTypeSchema = z.enum([
  'teorica',
  'resolucao',
  'revisao',
  'atualizacao',
  'pesquisa_curada',
]);

export const knowledgeSourceSeedSchema = z.object({
  slug: z.string().min(2).max(120),
  title: z.string().min(3).max(300),
  author: z.string().min(1).max(200),
  institution: z.string().min(1).max(200),
  year: z.number().int().min(1800).max(2100).nullable(),
  versionLabel: z.string().min(1).max(200),
  category: z.string().min(2).max(80),
  hierarchyTier: z.number().int().min(1).max(7),
  curriculumScope: curriculumScopeSchema,
  sourceUrl: z.string().url(),
  licenseType: z.string().min(2).max(200),
  usageConditions: z.string().min(2).max(500),
  acquisitionStatus: sourceAcquisitionStatusSchema,
  httpStatus: z.number().int().nullable().optional(),
  sha256: z.string().nullable().optional(),
  pageCount: z.number().int().nonnegative().nullable().optional(),
  tocSummary: z.array(z.string()).default([]),
  localRelativePath: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  acquiredAt: z.string().nullable().optional(),
});

export const sourcesManifestSchema = z.object({
  generatedAt: z.string(),
  totalSources: z.number().int().nonnegative(),
  summary: z.record(z.string(), z.number()),
  sources: z.array(knowledgeSourceSeedSchema),
});

export const studyUnitSeedSchema = z.object({
  code: z.string().regex(/^UNIT-[A-Z0-9-]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  subjectSlug: z.string().min(2),
  skillCode: z.string().min(2).nullable().optional(),
  title: z.string().min(5).max(200),
  contentArea: z.string().min(2).max(180),
  subcontent: z.string().min(2).max(180),
  curriculumScope: curriculumScopeSchema,
  priority: studyPrioritySchema,
  estimatedMinutes: z.number().int().min(10).max(180).default(35),
  prerequisites: z.array(z.string()).default([]),
  sourceRefs: z
    .array(
      z.object({
        sourceSlug: z.string().min(2),
        title: z.string().min(2),
        chapter: z.string().optional(),
        pages: z.string().optional(),
        url: z.string().url().optional(),
      })
    )
    .min(1),
  lessonMarkdown: z.string().min(600),
  concepts: z
    .array(
      z.object({
        term: z.string().min(2),
        definition: z.string().min(10),
      })
    )
    .min(3),
  rulesAndExceptions: z
    .array(
      z.object({
        rule: z.string().min(8),
        exception: z.string().optional(),
        legalRef: z.string().optional(),
      })
    )
    .min(2),
  examples: z
    .array(
      z.object({
        title: z.string().min(3),
        scenario: z.string().min(10),
        analysis: z.string().min(10),
      })
    )
    .min(2),
  commonTraps: z
    .array(
      z.object({
        trap: z.string().min(8),
        howToAvoid: z.string().min(8),
      })
    )
    .min(2),
  summarySchema: z.string().min(40),
  activeRecallPrompts: z
    .array(
      z.object({
        id: z.string().min(2),
        question: z.string().min(8),
        expectedKeyPoints: z.string().min(8),
      })
    )
    .min(3),
  progressiveExercises: z
    .array(
      z.object({
        level: z.enum(['basico', 'intermediario', 'prova']),
        prompt: z.string().min(10),
        expectedAnswer: z.string().min(8),
        boardStyle: z.string().optional(),
      })
    )
    .min(2),
  masteryCriteria: z.object({
    minUnseenQuestions: z.number().int().min(3).max(40).default(5),
    minReliableAccuracy: z.number().min(0.5).max(1).default(0.75),
    requiresNote: z.boolean().default(true),
    targetDescription: z.string().min(10),
  }),
  examDivergences: z
    .array(
      z.object({
        exam: z.string().min(2),
        difference: z.string().min(5),
        prevalentRule: z.string().min(5),
      })
    )
    .default([]),
  licenseNote: z.string().min(5),
  batchTag: z.string().default('lote-01'),
  status: z.enum(['draft', 'published']).default('published'),
  displayOrder: z.number().int().nonnegative().default(0),
});

export const videoLessonSeedSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  subjectSlug: z.string().min(2),
  skillCode: z.string().nullable().optional(),
  studyUnitCode: z.string().nullable().optional(),
  title: z.string().min(4).max(240),
  lessonType: videoLessonTypeSchema,
  instructor: z.string().min(2).max(160),
  channelName: z.string().min(2).max(160),
  videoUrl: z.string().url(),
  provider: z.string().default('youtube'),
  priority: studyPrioritySchema,
  requiresLegalCheck: z.boolean().default(false),
  prerequisites: z.array(z.string()).default([]),
  associatedMaterial: z.string().optional(),
  durationSeconds: z.number().int().positive().nullable().optional(),
  notes: z.string().optional(),
  displayOrder: z.number().int().nonnegative().default(0),
});

export const monitoredChannelSeedSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2).max(140),
  channelUrl: z.string().url(),
  specialty: z.string().min(4).max(240),
  priority: studyPrioritySchema.default('high'),
  displayOrder: z.number().int().nonnegative().default(0),
});

export const repertoireCardSeedSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  category: z.enum(['literatura', 'pesquisa_seguranca', 'normativo']),
  theme: z.string().min(3).max(200),
  bibliographicReference: z.string().min(5).max(400),
  author: z.string().min(2).max(200),
  year: z.number().int().min(1500).max(2100).nullable(),
  mainEvidence: z.string().min(15),
  centralConcept: z.string().min(10),
  securitySocietyLink: z.string().min(15),
  argumentativeApplication: z.string().min(15),
  sourceLimitations: z.string().min(10),
  sourceSlug: z.string().nullable().optional(),
  displayOrder: z.number().int().nonnegative().default(0),
});

export type StudyUnitSeed = z.infer<typeof studyUnitSeedSchema>;
export type VideoLessonSeed = z.infer<typeof videoLessonSeedSchema>;
export type MonitoredChannelSeed = z.infer<typeof monitoredChannelSeedSchema>;
export type RepertoireCardSeed = z.infer<typeof repertoireCardSeedSchema>;

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v') ?? '';
        return /^[A-Za-z0-9_-]{11}$/.test(v) ? v : null;
      }
      if (parsed.pathname.startsWith('/embed/')) {
        const candidate = parsed.pathname.replace('/embed/', '').split('/')[0] ?? '';
        return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeExternalUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (key.toLowerCase().startsWith('utm_')) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}
