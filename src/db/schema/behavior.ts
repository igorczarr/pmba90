import {
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { candidateGenderEnum, competitionModalityEnum } from './competitions';
import { attempts } from './practice';

export const studyProfileTierEnum = pgEnum('study_profile_tier', [
  'manutencao',
  'regular',
  'intensivo',
  'imersao',
]);

export const missionScopeEnum = pgEnum('mission_scope', [
  'daily',
  'weekly',
  'mastery',
]);

export const missionStatusEnum = pgEnum('mission_status', [
  'active',
  'completed',
  'expired',
]);

export const recommendationOutcomeEnum = pgEnum('recommendation_outcome', [
  'presented',
  'accepted',
  'skipped',
  'completed',
]);

export interface ImplementationIntention {
  id: string;
  trigger: string;
  action: string;
  durationMinutes: number;
}

export interface MissionBlockSpec {
  id: string;
  kind: 'review' | 'weakness' | 'novel_explore' | 'mixed';
  label: string;
  subjectId?: string;
  subjectName?: string;
  skillId?: string;
  skillCode?: string;
  durationMinutes: number;
  questionCount: number;
  reason: string;
}

export const learningEvents = pgTable(
  'learning_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventType: text('event_type').notNull(),
    schemaVersion: integer('schema_version').notNull().default(1),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id'),
    entity: jsonb('entity').$type<Record<string, unknown>>().notNull().default({}),
    result: jsonb('result').$type<Record<string, unknown>>().notNull().default({}),
    context: jsonb('context').$type<Record<string, unknown>>().notNull().default({}),
    idempotencyKey: text('idempotency_key').unique(),
    occurredAt: timestamp('occurred_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('learning_events_user_occurred_idx').on(table.userId, table.occurredAt),
    index('learning_events_user_type_idx').on(table.userId, table.eventType),
  ]
);

export const userStudyProfiles = pgTable(
  'user_study_profiles',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    profileTier: studyProfileTierEnum('profile_tier').notNull().default('regular'),
    dailyMinutesTarget: integer('daily_minutes_target').notNull().default(30),
    dailyQuestionsTarget: integer('daily_questions_target').notNull().default(15),
    weeklyDaysTarget: integer('weekly_days_target').notNull().default(6),
    scheduledRestWeekday: smallint('scheduled_rest_weekday'),
    targetRegionCode: text('target_region_code'),
    targetGender: candidateGenderEnum('target_gender'),
    targetModality: competitionModalityEnum('target_modality'),
    implementationIntentions: jsonb('implementation_intentions')
      .$type<ImplementationIntention[]>()
      .notNull()
      .default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('user_study_profiles_region_bracket_idx').on(
      table.targetRegionCode,
      table.targetGender,
      table.targetModality
    ),
  ]
);

export const xpLedger = pgTable(
  'xp_ledger',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sourceType: text('source_type').notNull(),
    sourceRefId: text('source_ref_id').notNull(),
    xpAmount: integer('xp_amount').notNull(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('xp_ledger_user_created_idx').on(table.userId, table.createdAt)]
);

export const achievementAwards = pgTable(
  'achievement_awards',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    achievementCode: text('achievement_code').notNull(),
    evidence: jsonb('evidence').$type<Record<string, unknown>>(),
    awardedAt: timestamp('awarded_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('achievement_awards_user_code_uidx').on(
      table.userId,
      table.achievementCode
    ),
  ]
);

export const missionRecords = pgTable(
  'mission_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    periodKey: text('period_key').notNull(),
    scope: missionScopeEnum('scope').notNull(),
    missionType: text('mission_type').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    targetCount: integer('target_count').notNull(),
    currentCount: integer('current_count').notNull().default(0),
    minAccuracy: numeric('min_accuracy', { precision: 4, scale: 2 }),
    xpReward: integer('xp_reward').notNull().default(50),
    status: missionStatusEnum('status').notNull().default('active'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('mission_records_user_period_type_uidx').on(
      table.userId,
      table.periodKey,
      table.missionType
    ),
  ]
);

export const recommendationLogs = pgTable(
  'recommendation_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    durationMinutes: integer('duration_minutes').notNull(),
    blocks: jsonb('blocks').$type<MissionBlockSpec[]>().notNull(),
    rationale: text('rationale').notNull(),
    scoreBreakdown: jsonb('score_breakdown').$type<Record<string, unknown>>(),
    outcome: recommendationOutcomeEnum('outcome')
      .notNull()
      .default('presented'),
    attemptId: uuid('attempt_id').references(() => attempts.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
  },
  (table) => [
    index('recommendation_logs_user_created_idx').on(
      table.userId,
      table.createdAt
    ),
  ]
);
