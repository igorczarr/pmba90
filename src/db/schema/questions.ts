import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { skills, subjects } from './syllabus';

export const originTypeEnum = pgEnum('origin_type', [
  'official',
  'licensed',
  'user_archive',
  'ai_generated',
]);

export const validationLevelEnum = pgEnum('validation_level', ['A', 'B', 'C']);

export const commandTypeEnum = pgEnum('command_type', [
  'correct',
  'incorrect',
  'except',
  'inference',
  'hypothetical_case',
  'association',
  'complete',
  'judge',
]);

export const questionStatusEnum = pgEnum('question_status', [
  'draft',
  'published',
  'archived',
]);

export const optionLetterEnum = pgEnum('option_letter', ['A', 'B', 'C', 'D', 'E']);

export const answerKeyStatusEnum = pgEnum('answer_key_status', [
  'preliminary',
  'definitive',
  'rectified',
  'annulled_award_all',
  'annulled_removed',
]);

export const questionSources = pgTable('question_sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  originType: originTypeEnum('origin_type').notNull(),
  title: text('title').notNull(),
  boardName: text('board_name'),
  examYear: integer('exam_year'),
  documentFilename: text('document_filename'),
  sourceUrl: text('source_url'),
  licenseNotes: text('license_notes'),
  validationLevel: validationLevelEnum('validation_level').notNull().default('C'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable('questions', {
  id: uuid('id').defaultRandom().primaryKey(),
  externalCode: text('external_code').unique(),
  sourceId: uuid('source_id')
    .notNull()
    .references(() => questionSources.id, { onDelete: 'restrict' }),
  subjectId: uuid('subject_id')
    .notNull()
    .references(() => subjects.id, { onDelete: 'restrict' }),
  originType: originTypeEnum('origin_type').notNull(),
  boardName: text('board_name'),
  examYear: integer('exam_year'),
  questionNumber: integer('question_number'),
  questionType: text('question_type').notNull().default('conceitual'),
  commandType: commandTypeEnum('command_type').notNull().default('correct'),
  editorialDifficulty: smallint('editorial_difficulty').notNull().default(3),
  expectedSeconds: integer('expected_seconds').notNull().default(150),
  validationLevel: validationLevelEnum('validation_level').notNull().default('C'),
  status: questionStatusEnum('status').notNull().default('draft'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const questionVersions = pgTable(
  'question_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull().default(1),
    isCurrent: boolean('is_current').notNull().default(true),
    contextText: text('context_text'),
    stem: text('stem').notNull(),
    sourcePage: integer('source_page'),
    objectiveExplanation: text('objective_explanation').notNull(),
    deepExplanation: text('deep_explanation'),
    conceptualFoundation: text('conceptual_foundation'),
    legalFoundation: text('legal_foundation'),
    resolutionStrategy: text('resolution_strategy'),
    trapAnalysis: text('trap_analysis'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('question_versions_q_ver_uidx').on(
      table.questionId,
      table.versionNumber
    ),
  ]
);

export const questionOptions = pgTable(
  'question_options',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    questionVersionId: uuid('question_version_id')
      .notNull()
      .references(() => questionVersions.id, { onDelete: 'cascade' }),
    letter: optionLetterEnum('letter').notNull(),
    text: text('text').notNull(),
    distractorAnalysis: text('distractor_analysis'),
    displayOrder: integer('display_order').notNull(),
  },
  (table) => [
    uniqueIndex('question_options_qv_letter_uidx').on(
      table.questionVersionId,
      table.letter
    ),
  ]
);

export const questionAnswerKeys = pgTable(
  'question_answer_keys',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    questionVersionId: uuid('question_version_id')
      .notNull()
      .references(() => questionVersions.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull().default(1),
    status: answerKeyStatusEnum('status').notNull().default('definitive'),
    correctLetter: optionLetterEnum('correct_letter'),
    officialReason: text('official_reason'),
    isCurrent: boolean('is_current').notNull().default(true),
    effectiveAt: timestamp('effective_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('question_answer_keys_qv_ver_uidx').on(
      table.questionVersionId,
      table.versionNumber
    ),
  ]
);

export const questionSkillMap = pgTable(
  'question_skill_map',
  {
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    skillId: uuid('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    isPrimary: boolean('is_primary').notNull().default(true),
  },
  (table) => [primaryKey({ columns: [table.questionId, table.skillId] })]
);
