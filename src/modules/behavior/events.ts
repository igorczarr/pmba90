import type { Database, TransactionDatabase } from '@/db';
import { learningEvents } from '@/db/schema';

export type LearningEventType =
  | 'study_session_started'
  | 'study_session_completed'
  | 'question_graded'
  | 'error_diagnosed'
  | 'review_completed'
  | 'exam_submitted'
  | 'mission_completed'
  | 'streak_extended'
  | 'recommendation_responded'
  | 'study_lesson_read'
  | 'study_note_saved';

export interface RecordLearningEventInput {
  eventType: LearningEventType;
  userId: string;
  sessionId?: string | null;
  entity?: Record<string, unknown>;
  result?: Record<string, unknown>;
  context?: Record<string, unknown>;
  idempotencyKey?: string;
  occurredAt?: Date;
}

export async function recordLearningEvent(
  db: Database | TransactionDatabase,
  input: RecordLearningEventInput
): Promise<void> {
  await db
    .insert(learningEvents)
    .values({
      eventType: input.eventType,
      schemaVersion: 1,
      userId: input.userId,
      sessionId: input.sessionId ?? null,
      entity: input.entity ?? {},
      result: input.result ?? {},
      context: input.context ?? {},
      idempotencyKey: input.idempotencyKey ?? null,
      occurredAt: input.occurredAt ?? new Date(),
    })
    .onConflictDoNothing({ target: learningEvents.idempotencyKey });
}
