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
