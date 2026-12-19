import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { competitionVersions, scoringRulesets } from './competitions';
import {
  optionLetterEnum,
  questionAnswerKeys,
  questionVersions,
  questions,
} from './questions';

export const examTypeEnum = pgEnum('exam_type', [
  'historical',
  'diagnostic',
  'custom',
  'error_recovery',
  'mixed',
]);

export const attemptModeEnum = pgEnum('attempt_mode', [
  'practice',
  'diagnostic',
  'exam',
  'review',
]);

export const attemptStatusEnum = pgEnum('attempt_status', [
  'in_progress',
  'submitted',
  'abandoned',
]);

export interface AttemptResultSnapshot {
  simulatedScore: number;
  maxPossibleScore: number;
  passedMinimumScore: boolean;
  totalQuestions: number;
  answeredCount: number;
  blankCount: number;
  correctCount: number;
  unseenTotal: number;
  unseenCorrect: number;
  unseenReliableTotal: number;
  unseenReliableCorrect: number;
  repeatedTotal: number;
  repeatedCorrect: number;
  chutesCount: number;
  annulledAwardedCount: number;
  bySubject: Array<{
    subjectId: string;
    subjectName: string;
    area: 'general' | 'specific';
    total: number;
    correct: number;
    score: number;
  }>;
  computedAt: string;
}

export const examinations = pgTable('examinations', {
  id: uuid('id').defaultRandom().primaryKey(),
  competitionVersionId: uuid('competition_version_id')
    .notNull()
    .references(() => competitionVersions.id, { onDelete: 'restrict' }),
  scoringRulesetId: uuid('scoring_ruleset_id')
    .notNull()
    .references(() => scoringRulesets.id, { onDelete: 'restrict' }),
  createdByUserId: text('created_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  examType: examTypeEnum('exam_type').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(270),
  isOfficialTemplate: boolean('is_official_template').notNull().default(false),
  config: jsonb('config').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const examinationItems = pgTable('examination_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  examinationId: uuid('examination_id')
    .notNull()
    .references(() => examinations.id, { onDelete: 'cascade' }),
  questionId: uuid('question_id')
    .notNull()
    .references(() => questions.id, { onDelete: 'restrict' }),
  questionVersionId: uuid('question_version_id')
    .notNull()
    .references(() => questionVersions.id, { onDelete: 'restrict' }),
  position: integer('position').notNull(),
  weight: numeric('weight', { precision: 6, scale: 2 }).notNull().default('1.25'),
});

export const attempts = pgTable(
  'attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    examinationId: uuid('examination_id').references(() => examinations.id, {
      onDelete: 'set null',
    }),
    mode: attemptModeEnum('mode').notNull(),
    status: attemptStatusEnum('status').notNull().default('in_progress'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    elapsedSeconds: integer('elapsed_seconds').notNull().default(0),
    resultSnapshot: jsonb('result_snapshot').$type<AttemptResultSnapshot>(),
  },
  (table) => [index('attempts_user_mode_idx').on(table.userId, table.mode)]
);

export const attemptResponses = pgTable(
  'attempt_responses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => attempts.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'restrict' }),
    questionVersionId: uuid('question_version_id')
      .notNull()
      .references(() => questionVersions.id, { onDelete: 'restrict' }),
    answerKeyId: uuid('answer_key_id')
      .notNull()
      .references(() => questionAnswerKeys.id, { onDelete: 'restrict' }),
    selectedLetter: optionLetterEnum('selected_letter'),
    isCorrect: boolean('is_correct').notNull(),
    isFirstSeen: boolean('is_first_seen').notNull(),
    attemptNumberForQuestion: integer('attempt_number_for_question')
      .notNull()
      .default(1),
    confidenceLevel: smallint('confidence_level').notNull(),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    flaggedForReview: boolean('flagged_for_review').notNull().default(false),
    answeredAt: timestamp('answered_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('attempt_responses_user_q_idx').on(table.userId, table.questionId),
    index('attempt_responses_user_unseen_idx').on(
      table.userId,
      table.isFirstSeen,
      table.answeredAt
    ),
    index('attempt_responses_attempt_q_idx').on(table.attemptId, table.questionId),
  ]
);
