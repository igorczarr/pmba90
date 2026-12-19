import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { questionVersions, questions } from './questions';

export const questionReportCategoryEnum = pgEnum('question_report_category', [
  'gabarito',
  'enunciado',
  'texto_base',
  'comentario',
  'legislacao_desatualizada',
  'outro',
]);

export const questionReportStatusEnum = pgEnum('question_report_status', [
  'open',
  'resolved',
  'dismissed',
]);

export const questionReports = pgTable(
  'question_reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    questionVersionId: uuid('question_version_id')
      .notNull()
      .references(() => questionVersions.id, { onDelete: 'cascade' }),
    reportedByUserId: text('reported_by_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: questionReportCategoryEnum('category').notNull(),
    description: text('description'),
    status: questionReportStatusEnum('status').notNull().default('open'),
    resolutionNotes: text('resolution_notes'),
    resolvedByUserId: text('resolved_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (table) => [
    index('question_reports_status_created_idx').on(
      table.status,
      table.createdAt
    ),
    index('question_reports_question_idx').on(table.questionId),
  ]
);
