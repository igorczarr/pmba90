import {
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { competitionVersions } from './competitions';

export const syllabusAreaEnum = pgEnum('syllabus_area', ['general', 'specific']);

export const subjects = pgTable(
  'subjects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    competitionVersionId: uuid('competition_version_id')
      .notNull()
      .references(() => competitionVersions.id, { onDelete: 'cascade' }),
    area: syllabusAreaEnum('area').notNull(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    displayOrder: integer('display_order').notNull().default(0),
    expectedQuestionsCount: integer('expected_questions_count'),
  },
  (table) => [
    uniqueIndex('subjects_version_slug_uidx').on(
      table.competitionVersionId,
      table.slug
    ),
  ]
);

export const topics = pgTable(
  'topics',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    displayOrder: integer('display_order').notNull().default(0),
  },
  (table) => [
    uniqueIndex('topics_subject_slug_uidx').on(table.subjectId, table.slug),
  ]
);

export const subtopics = pgTable(
  'subtopics',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    displayOrder: integer('display_order').notNull().default(0),
  },
  (table) => [
    uniqueIndex('subtopics_topic_slug_uidx').on(table.topicId, table.slug),
  ]
);

export const skills = pgTable('skills', {
  id: uuid('id').defaultRandom().primaryKey(),
  subtopicId: uuid('subtopic_id')
    .notNull()
    .references(() => subtopics.id, { onDelete: 'cascade' }),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  masteryMinSample: integer('mastery_min_sample').notNull().default(20),
  masteryMinAccuracy: numeric('mastery_min_accuracy', { precision: 4, scale: 2 })
    .notNull()
    .default('0.80'),
});
