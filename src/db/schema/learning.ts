import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { attemptResponses } from './practice';
import { skills } from './syllabus';

export const errorCodeEnum = pgEnum('error_code', [
  'E1',
  'E2',
  'E3',
  'E4',
  'E5',
  'E6',
  'E7',
  'E8',
  'E9',
]);

export const fsrsStateEnum = pgEnum('fsrs_state', [
  'new',
  'learning',
  'review',
  'relearning',
]);

export const errorDiagnoses = pgTable(
  'error_diagnoses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    responseId: uuid('response_id')
      .notNull()
      .references(() => attemptResponses.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    errorCode: errorCodeEnum('error_code').notNull(),
    isPrimary: boolean('is_primary').notNull().default(true),
    isAutoSuggested: boolean('is_auto_suggested').notNull().default(true),
    confirmedByUser: boolean('confirmed_by_user').notNull().default(false),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('error_diagnoses_user_code_idx').on(table.userId, table.errorCode),
    index('error_diagnoses_response_idx').on(table.responseId),
  ]
);

export const reviewStates = pgTable(
  'review_states',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    skillId: uuid('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    fsrsState: fsrsStateEnum('fsrs_state').notNull().default('new'),
    stability: doublePrecision('stability').notNull().default(0),
    difficulty: doublePrecision('difficulty').notNull().default(0),
    learningStep: integer('learning_step').notNull().default(0),
    elapsedDays: integer('elapsed_days').notNull().default(0),
    scheduledDays: integer('scheduled_days').notNull().default(0),
    reps: integer('reps').notNull().default(0),
    lapses: integer('lapses').notNull().default(0),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull().defaultNow(),
    lastReviewAt: timestamp('last_review_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('review_states_user_skill_uidx').on(table.userId, table.skillId),
    index('review_states_user_due_idx').on(table.userId, table.dueAt),
  ]
);

export const reviewEvents = pgTable(
  'review_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reviewStateId: uuid('review_state_id')
      .notNull()
      .references(() => reviewStates.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    skillId: uuid('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    responseId: uuid('response_id')
      .notNull()
      .references(() => attemptResponses.id, { onDelete: 'cascade' }),
    fsrsRating: smallint('fsrs_rating').notNull(),
    wasUnseenQuestion: boolean('was_unseen_question').notNull(),
    previousStability: doublePrecision('previous_stability').notNull(),
    newStability: doublePrecision('new_stability').notNull(),
    previousDueAt: timestamp('previous_due_at', { withTimezone: true }).notNull(),
    newDueAt: timestamp('new_due_at', { withTimezone: true }).notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('review_events_user_skill_idx').on(table.userId, table.skillId),
  ]
);
