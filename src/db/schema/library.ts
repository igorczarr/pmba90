import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { skills, subjects } from './syllabus';

export const curriculumScopeEnum = pgEnum('curriculum_scope', [
  'especifico_pmba',
  'nucleo_comum_regional',
  'complementar',
  'atualidades',
  'repertorio_redacao',
  'formacao_profissional',
]);

export const sourceAcquisitionStatusEnum = pgEnum('source_acquisition_status', [
  'acquired',
  'metadata_only',
  'manual_required',
  'unavailable',
]);

export const studyPriorityEnum = pgEnum('study_priority', [
  'high',
  'medium',
  'low',
]);

export const studyUnitStatusEnum = pgEnum('study_unit_status', [
  'draft',
  'published',
]);

export const userStudyStatusEnum = pgEnum('user_study_status', [
  'not_started',
  'in_progress',
  'studied',
  'validated',
]);

export const videoLessonTypeEnum = pgEnum('video_lesson_type', [
  'teorica',
  'resolucao',
  'revisao',
  'atualizacao',
  'pesquisa_curada',
]);

export interface StudySourceRef {
  sourceSlug: string;
  title: string;
  chapter?: string;
  pages?: string;
  url?: string;
}

export interface StudyConcept {
  term: string;
  definition: string;
}

export interface StudyRuleException {
  rule: string;
  exception?: string;
  legalRef?: string;
}

export interface StudyExample {
  title: string;
  scenario: string;
  analysis: string;
}

export interface StudyTrap {
  trap: string;
  howToAvoid: string;
}

export interface ActiveRecallPrompt {
  id: string;
  question: string;
  expectedKeyPoints: string;
}

export interface ProgressiveExercise {
  level: 'basico' | 'intermediario' | 'prova';
  prompt: string;
  expectedAnswer: string;
  boardStyle?: string;
}

export interface MasteryCriteria {
  minUnseenQuestions: number;
  minReliableAccuracy: number;
  requiresNote: boolean;
  targetDescription: string;
}

export interface ExamDivergence {
  exam: string;
  difference: string;
  prevalentRule: string;
}

export interface DailyPlanQueueItem {
  studyUnitId: string;
  unitCode: string;
  title: string;
  subjectName: string;
  skillCode: string | null;
  priorityScore: number;
  reason: string;
  estimatedMinutes: number;
}

export interface DailyTimeAllocation {
  readingMinutes: number;
  videoMinutes: number;
  summaryMinutes: number;
  questionsMinutes: number;
  questionsTarget: number;
}

export const knowledgeSources = pgTable(
  'knowledge_sources',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    author: text('author').notNull(),
    institution: text('institution').notNull(),
    year: integer('year'),
    versionLabel: text('version_label').notNull(),
    category: text('category').notNull(),
    hierarchyTier: smallint('hierarchy_tier').notNull().default(5),
    curriculumScope: curriculumScopeEnum('curriculum_scope')
      .notNull()
      .default('complementar'),
    sourceUrl: text('source_url').notNull(),
    licenseType: text('license_type').notNull(),
    usageConditions: text('usage_conditions').notNull(),
    acquisitionStatus: sourceAcquisitionStatusEnum('acquisition_status')
      .notNull()
      .default('manual_required'),
    httpStatus: integer('http_status'),
    sha256: text('sha256'),
    pageCount: integer('page_count'),
    tocSummary: jsonb('toc_summary').$type<string[]>().notNull().default([]),
    localRelativePath: text('local_relative_path'),
    notes: text('notes'),
    acquiredAt: timestamp('acquired_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('knowledge_sources_category_idx').on(table.category),
    index('knowledge_sources_status_idx').on(table.acquisitionStatus),
  ]
);

export const studyUnits = pgTable(
  'study_units',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    code: text('code').notNull().unique(),
    slug: text('slug').notNull().unique(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    skillId: uuid('skill_id').references(() => skills.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    contentArea: text('content_area').notNull(),
    subcontent: text('subcontent').notNull(),
    curriculumScope: curriculumScopeEnum('curriculum_scope')
      .notNull()
      .default('nucleo_comum_regional'),
    priority: studyPriorityEnum('priority').notNull().default('high'),
    estimatedMinutes: integer('estimated_minutes').notNull().default(35),
    prerequisites: jsonb('prerequisites').$type<string[]>().notNull().default([]),
    sourceRefs: jsonb('source_refs').$type<StudySourceRef[]>().notNull().default([]),
    lessonMarkdown: text('lesson_markdown').notNull(),
    concepts: jsonb('concepts').$type<StudyConcept[]>().notNull().default([]),
    rulesAndExceptions: jsonb('rules_and_exceptions')
      .$type<StudyRuleException[]>()
      .notNull()
      .default([]),
    examples: jsonb('examples').$type<StudyExample[]>().notNull().default([]),
    commonTraps: jsonb('common_traps').$type<StudyTrap[]>().notNull().default([]),
    summarySchema: text('summary_schema').notNull(),
    activeRecallPrompts: jsonb('active_recall_prompts')
      .$type<ActiveRecallPrompt[]>()
      .notNull()
      .default([]),
    progressiveExercises: jsonb('progressive_exercises')
      .$type<ProgressiveExercise[]>()
      .notNull()
      .default([]),
    masteryCriteria: jsonb('mastery_criteria').$type<MasteryCriteria>().notNull(),
    examDivergences: jsonb('exam_divergences')
      .$type<ExamDivergence[]>()
      .notNull()
      .default([]),
    licenseNote: text('license_note').notNull(),
    batchTag: text('batch_tag').notNull().default('lote-01'),
    status: studyUnitStatusEnum('status').notNull().default('published'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('study_units_subject_idx').on(table.subjectId),
    index('study_units_skill_idx').on(table.skillId),
    index('study_units_status_idx').on(table.status),
  ]
);

export const videoLessons = pgTable(
  'video_lessons',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    skillId: uuid('skill_id').references(() => skills.id, { onDelete: 'set null' }),
    studyUnitId: uuid('study_unit_id').references(() => studyUnits.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    lessonType: videoLessonTypeEnum('lesson_type').notNull().default('teorica'),
    instructor: text('instructor').notNull(),
    channelName: text('channel_name').notNull(),
    videoUrl: text('video_url').notNull(),
    youtubeVideoId: text('youtube_video_id'),
    provider: text('provider').notNull().default('youtube'),
    priority: studyPriorityEnum('priority').notNull().default('high'),
    requiresLegalCheck: boolean('requires_legal_check').notNull().default(false),
    prerequisites: jsonb('prerequisites').$type<string[]>().notNull().default([]),
    associatedMaterial: text('associated_material'),
    durationSeconds: integer('duration_seconds'),
    notes: text('notes'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('video_lessons_subject_idx').on(table.subjectId),
    index('video_lessons_unit_idx').on(table.studyUnitId),
  ]
);

export const monitoredChannels = pgTable('monitored_channels', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  channelUrl: text('channel_url').notNull(),
  specialty: text('specialty').notNull(),
  priority: studyPriorityEnum('priority').notNull().default('high'),
  displayOrder: integer('display_order').notNull().default(0),
});

export const repertoireCards = pgTable(
  'repertoire_cards',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    category: text('category').notNull(),
    theme: text('theme').notNull(),
    bibliographicReference: text('bibliographic_reference').notNull(),
    author: text('author').notNull(),
    year: integer('year'),
    mainEvidence: text('main_evidence').notNull(),
    centralConcept: text('central_concept').notNull(),
    securitySocietyLink: text('security_society_link').notNull(),
    argumentativeApplication: text('argumentative_application').notNull(),
    sourceLimitations: text('source_limitations').notNull(),
    sourceSlug: text('source_slug'),
    displayOrder: integer('display_order').notNull().default(0),
  },
  (table) => [index('repertoire_cards_category_idx').on(table.category)]
);

export const userStudyProgress = pgTable(
  'user_study_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    studyUnitId: uuid('study_unit_id')
      .notNull()
      .references(() => studyUnits.id, { onDelete: 'cascade' }),
    status: userStudyStatusEnum('status').notNull().default('not_started'),
    lessonReadAt: timestamp('lesson_read_at', { withTimezone: true }),
    lessonReadingSeconds: integer('lesson_reading_seconds').notNull().default(0),
    videoWatchedSeconds: integer('video_watched_seconds').notNull().default(0),
    videoCompletedAt: timestamp('video_completed_at', { withTimezone: true }),
    noteCompletedAt: timestamp('note_completed_at', { withTimezone: true }),
    questionsValidatedAt: timestamp('questions_validated_at', { withTimezone: true }),
    lastInteractedAt: timestamp('last_interacted_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('user_study_progress_user_unit_uidx').on(
      table.userId,
      table.studyUnitId
    ),
    index('user_study_progress_user_status_idx').on(table.userId, table.status),
  ]
);

export const userVideoProgress = pgTable(
  'user_video_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    videoLessonId: uuid('video_lesson_id')
      .notNull()
      .references(() => videoLessons.id, { onDelete: 'cascade' }),
    watchedSeconds: integer('watched_seconds').notNull().default(0),
    completed: boolean('completed').notNull().default(false),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    lastWatchedAt: timestamp('last_watched_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('user_video_progress_user_video_uidx').on(
      table.userId,
      table.videoLessonId
    ),
  ]
);

export const userStudyNotes = pgTable(
  'user_study_notes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    studyUnitId: uuid('study_unit_id')
      .notNull()
      .references(() => studyUnits.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    summaryMarkdown: text('summary_markdown').notNull().default(''),
    activeRecallAnswers: jsonb('active_recall_answers')
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    keyTakeaways: jsonb('key_takeaways').$type<string[]>().notNull().default([]),
    wordCount: integer('word_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('user_study_notes_user_unit_uidx').on(
      table.userId,
      table.studyUnitId
    ),
  ]
);

export const dailyStudyPlans = pgTable(
  'daily_study_plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    planDate: text('plan_date').notNull(),
    primaryUnitId: uuid('primary_unit_id').references(() => studyUnits.id, {
      onDelete: 'set null',
    }),
    alternativeUnitId: uuid('alternative_unit_id').references(() => studyUnits.id, {
      onDelete: 'set null',
    }),
    dailyMinutesTarget: integer('daily_minutes_target').notNull().default(30),
    rationale: text('rationale').notNull(),
    queueSnapshot: jsonb('queue_snapshot')
      .$type<DailyPlanQueueItem[]>()
      .notNull()
      .default([]),
    timeAllocation: jsonb('time_allocation').$type<DailyTimeAllocation>().notNull(),
    recalculatedAt: timestamp('recalculated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('daily_study_plans_user_date_uidx').on(
      table.userId,
      table.planDate
    ),
  ]
);

export const studyAnnotationKindEnum = pgEnum('study_annotation_kind', [
  'highlight',
  'underline',
  'pin',
  'comment',
]);

export const studyAnnotationColorEnum = pgEnum('study_annotation_color', [
  'amber',
  'olive',
  'crimson',
]);

export const userStudyAnnotations = pgTable(
  'user_study_annotations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    studyUnitId: uuid('study_unit_id')
      .notNull()
      .references(() => studyUnits.id, { onDelete: 'cascade' }),
    blockId: text('block_id').notNull(),
    kind: studyAnnotationKindEnum('kind').notNull(),
    color: studyAnnotationColorEnum('color').notNull().default('amber'),
    startOffset: integer('start_offset').notNull(),
    endOffset: integer('end_offset').notNull(),
    selectedText: text('selected_text').notNull(),
    commentText: text('comment_text'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('user_study_annotations_user_unit_idx').on(
      table.userId,
      table.studyUnitId
    ),
  ]
);
