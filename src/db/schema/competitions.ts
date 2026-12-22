import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const competitionVersionStatusEnum = pgEnum('competition_version_status', [
  'historical',
  'active',
  'draft',
]);

export const annulledPolicyEnum = pgEnum('annulled_policy', [
  'award_all',
  'exclude',
]);

export const candidateGenderEnum = pgEnum('candidate_gender', [
  'masculino',
  'feminino',
]);

export const competitionModalityEnum = pgEnum('competition_modality', [
  'ampla',
  'negros',
]);

export const cutoffDataConfidenceEnum = pgEnum('cutoff_data_confidence', [
  'official_homologated',
  'derived_from_homologated',
]);

export const competitions = pgTable('competitions', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  agency: text('agency').notNull(),
  roleTitle: text('role_title').notNull(),
  stateCode: text('state_code').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const competitionVersions = pgTable(
  'competition_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    competitionId: uuid('competition_id')
      .notNull()
      .references(() => competitions.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    status: competitionVersionStatusEnum('status').notNull().default('historical'),
    boardName: text('board_name'),
    examDate: date('exam_date'),
    publishedAt: date('published_at'),
    totalQuestions: integer('total_questions').notNull(),
    generalQuestions: integer('general_questions').notNull(),
    specificQuestions: integer('specific_questions').notNull(),
    optionsCount: integer('options_count').notNull().default(5),
    durationMinutes: integer('duration_minutes').notNull().default(270),
    minPassingScore: numeric('min_passing_score', { precision: 6, scale: 2 })
      .notNull()
      .default('60.00'),
    sourceUrl: text('source_url'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('competition_versions_comp_code_uidx').on(
      table.competitionId,
      table.code
    ),
  ]
);

export const scoringRulesets = pgTable('scoring_rulesets', {
  id: uuid('id').defaultRandom().primaryKey(),
  competitionVersionId: uuid('competition_version_id')
    .notNull()
    .references(() => competitionVersions.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  pointsPerGeneral: numeric('points_per_general', { precision: 6, scale: 2 })
    .notNull()
    .default('1.25'),
  pointsPerSpecific: numeric('points_per_specific', { precision: 6, scale: 2 })
    .notNull()
    .default('1.25'),
  wrongAnswerPenalty: numeric('wrong_answer_penalty', { precision: 6, scale: 2 })
    .notNull()
    .default('0.00'),
  blankAnswerPenalty: numeric('blank_answer_penalty', { precision: 6, scale: 2 })
    .notNull()
    .default('0.00'),
  annulledPolicy: annulledPolicyEnum('annulled_policy')
    .notNull()
    .default('award_all'),
  subjectMinimums: jsonb('subject_minimums').$type<Record<string, number>>(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const competitionRegions = pgTable(
  'competition_regions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    competitionVersionId: uuid('competition_version_id')
      .notNull()
      .references(() => competitionVersions.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    name: text('name').notNull(),
    headquartersCity: text('headquarters_city').notNull(),
    cprLabel: text('cpr_label').notNull(),
    displayOrder: integer('display_order').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('competition_regions_version_code_uidx').on(
      table.competitionVersionId,
      table.code
    ),
  ]
);

export const regionalCutoffs = pgTable(
  'regional_cutoffs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    regionId: uuid('region_id')
      .notNull()
      .references(() => competitionRegions.id, { onDelete: 'cascade' }),
    gender: candidateGenderEnum('gender').notNull(),
    modality: competitionModalityEnum('modality').notNull(),
    objectiveCutoffScore: numeric('objective_cutoff_score', {
      precision: 6,
      scale: 2,
    }).notNull(),
    tacticalTargetScore: numeric('tactical_target_score', {
      precision: 6,
      scale: 2,
    }).notNull(),
    finalCombinedCutoff: numeric('final_combined_cutoff', {
      precision: 6,
      scale: 2,
    }),
    vacancies: integer('vacancies'),
    applicants: integer('applicants'),
    competitionRatio: numeric('competition_ratio', { precision: 8, scale: 2 }),
    dataConfidence: cutoffDataConfidenceEnum('data_confidence')
      .notNull()
      .default('derived_from_homologated'),
    sourceLabel: text('source_label').notNull(),
    sourceUrl: text('source_url'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('regional_cutoffs_region_gender_mod_uidx').on(
      table.regionId,
      table.gender,
      table.modality
    ),
  ]
);
