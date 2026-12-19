import { and, eq } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  studyUnits,
  userStudyAnnotations,
  userStudyNotes,
  userStudyProgress,
  userVideoProgress,
  videoLessons,
} from '@/db/schema';
import { getUserSkillDiagnostics } from '@/modules/analytics/analytics-service';
import { recordLearningEvent } from '@/modules/behavior/events';
import { computeUnitValidationStatus } from './adaptive-schedule';
import { countFilledRecallAnswers, countWords, getTodayStudyPlan } from './library-queries';

async function recomputeAndSaveUnitStatus(
  db: Database,
  userId: string,
  studyUnitId: string,
  now = new Date()
) {
  const [unit] = await db
    .select()
    .from(studyUnits)
    .where(eq(studyUnits.id, studyUnitId))
    .limit(1);
  if (!unit) return null;

  const [prog] = await db
    .select()
    .from(userStudyProgress)
    .where(
      and(
        eq(userStudyProgress.userId, userId),
        eq(userStudyProgress.studyUnitId, studyUnitId)
      )
    )
    .limit(1);

  const [note] = await db
    .select()
    .from(userStudyNotes)
    .where(
      and(
        eq(userStudyNotes.userId, userId),
        eq(userStudyNotes.studyUnitId, studyUnitId)
      )
    )
    .limit(1);

  let skillUnseenReliableTotal = 0;
  let skillReliableAccuracy: number | null = null;
  let skillMasteryStatus:
    | 'amostra_insuficiente'
    | 'prioridade_alta'
    | 'em_desenvolvimento'
    | 'consolidada'
    | null = null;

  if (unit.skillId) {
    const diagnostics = await getUserSkillDiagnostics(db, userId);
    const diag = diagnostics.find((d) => d.skillId === unit.skillId);
    if (diag) {
      skillUnseenReliableTotal = diag.mastery.sampleProgress.current;
      skillReliableAccuracy = diag.mastery.reliableAccuracy;
      skillMasteryStatus = diag.mastery.status;
    }
  }

  const status = computeUnitValidationStatus({
    lessonReadAt: prog?.lessonReadAt ?? null,
    videoWatchedSeconds: prog?.videoWatchedSeconds ?? 0,
    noteWordCount: note?.wordCount ?? 0,
    activeRecallFilledCount: countFilledRecallAnswers(note?.activeRecallAnswers),
    minUnseenQuestions: unit.masteryCriteria.minUnseenQuestions,
    minReliableAccuracy: unit.masteryCriteria.minReliableAccuracy,
    requiresNote: unit.masteryCriteria.requiresNote,
    skillUnseenReliableTotal,
    skillReliableAccuracy,
    skillMasteryStatus,
  });

  const questionsValidatedAt =
    status === 'validated' ? (prog?.questionsValidatedAt ?? now) : null;

  await db
    .insert(userStudyProgress)
    .values({
      userId,
      studyUnitId,
      status,
      questionsValidatedAt,
      lastInteractedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userStudyProgress.userId, userStudyProgress.studyUnitId],
      set: {
        status,
        questionsValidatedAt,
        lastInteractedAt: now,
        updatedAt: now,
      },
    });

  return status;
}

export async function recordLessonReading(
  db: Database,
  userId: string,
  params: {
    studyUnitId: string;
    readingSecondsDelta?: number;
    markRead?: boolean;
  }
) {
  const now = new Date();
  const [unit] = await db
    .select({ id: studyUnits.id, code: studyUnits.code })
    .from(studyUnits)
    .where(eq(studyUnits.id, params.studyUnitId))
    .limit(1);
  if (!unit) return null;

  const [existing] = await db
    .select()
    .from(userStudyProgress)
    .where(
      and(
        eq(userStudyProgress.userId, userId),
        eq(userStudyProgress.studyUnitId, params.studyUnitId)
      )
    )
    .limit(1);

  const delta = Math.max(0, Math.min(3600, params.readingSecondsDelta ?? 0));
  const nextSeconds = (existing?.lessonReadingSeconds ?? 0) + delta;
  const lessonReadAt = params.markRead
    ? (existing?.lessonReadAt ?? now)
    : (existing?.lessonReadAt ?? null);

  await db
    .insert(userStudyProgress)
    .values({
      userId,
      studyUnitId: params.studyUnitId,
      status: lessonReadAt ? 'in_progress' : 'not_started',
      lessonReadAt,
      lessonReadingSeconds: nextSeconds,
      lastInteractedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userStudyProgress.userId, userStudyProgress.studyUnitId],
      set: {
        lessonReadAt,
        lessonReadingSeconds: nextSeconds,
        lastInteractedAt: now,
        updatedAt: now,
      },
    });

  const status = await recomputeAndSaveUnitStatus(db, userId, params.studyUnitId, now);

  if (params.markRead) {
    await recordLearningEvent(db, {
      eventType: 'study_lesson_read',
      userId,
      entity: { studyUnitId: unit.id, unitCode: unit.code },
      result: { status, readingSeconds: nextSeconds },
      idempotencyKey: `ev:lesson-read:${userId}:${unit.id}`,
    });
  }

  return { status, lessonReadAt: lessonReadAt?.toISOString() ?? null, lessonReadingSeconds: nextSeconds };
}

/**
 * Records video watch time ONLY. Never awards XP, streak, or mastery status (ADR-008).
 */
export async function recordVideoProgress(
  db: Database,
  userId: string,
  params: {
    videoLessonId: string;
    watchedSecondsDelta: number;
    completed?: boolean;
  }
) {
  const now = new Date();
  const [video] = await db
    .select()
    .from(videoLessons)
    .where(eq(videoLessons.id, params.videoLessonId))
    .limit(1);
  if (!video) return null;

  const [existing] = await db
    .select()
    .from(userVideoProgress)
    .where(
      and(
        eq(userVideoProgress.userId, userId),
        eq(userVideoProgress.videoLessonId, params.videoLessonId)
      )
    )
    .limit(1);

  const delta = Math.max(0, Math.min(7200, Math.round(params.watchedSecondsDelta)));
  const nextWatched = (existing?.watchedSeconds ?? 0) + delta;
  const completed = params.completed ? true : (existing?.completed ?? false);
  const completedAt = completed ? (existing?.completedAt ?? now) : null;

  await db
    .insert(userVideoProgress)
    .values({
      userId,
      videoLessonId: params.videoLessonId,
      watchedSeconds: nextWatched,
      completed,
      completedAt,
      lastWatchedAt: now,
    })
    .onConflictDoUpdate({
      target: [userVideoProgress.userId, userVideoProgress.videoLessonId],
      set: {
        watchedSeconds: nextWatched,
        completed,
        completedAt,
        lastWatchedAt: now,
      },
    });

  let unitStatus: string | null = null;
  if (video.studyUnitId) {
    const [uProg] = await db
      .select()
      .from(userStudyProgress)
      .where(
        and(
          eq(userStudyProgress.userId, userId),
          eq(userStudyProgress.studyUnitId, video.studyUnitId)
        )
      )
      .limit(1);

    const nextUnitVideoSeconds = (uProg?.videoWatchedSeconds ?? 0) + delta;
    await db
      .insert(userStudyProgress)
      .values({
        userId,
        studyUnitId: video.studyUnitId,
        status: 'in_progress',
        videoWatchedSeconds: nextUnitVideoSeconds,
        videoCompletedAt: completed ? (uProg?.videoCompletedAt ?? now) : (uProg?.videoCompletedAt ?? null),
        lastInteractedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [userStudyProgress.userId, userStudyProgress.studyUnitId],
        set: {
          videoWatchedSeconds: nextUnitVideoSeconds,
          videoCompletedAt: completed
            ? (uProg?.videoCompletedAt ?? now)
            : (uProg?.videoCompletedAt ?? null),
          lastInteractedAt: now,
          updatedAt: now,
        },
      });

    unitStatus = await recomputeAndSaveUnitStatus(db, userId, video.studyUnitId, now);
  }

  return {
    videoLessonId: params.videoLessonId,
    watchedSeconds: nextWatched,
    completed,
    unitStatus,
    xpAwarded: 0, // Explicit invariant: video watching alone never awards mastery XP
  };
}

export async function saveStudyNote(
  db: Database,
  userId: string,
  params: {
    studyUnitId: string;
    title: string;
    summaryMarkdown: string;
    activeRecallAnswers: Record<string, string>;
    keyTakeaways?: string[];
  }
) {
  const now = new Date();
  const [unit] = await db
    .select({ id: studyUnits.id, code: studyUnits.code })
    .from(studyUnits)
    .where(eq(studyUnits.id, params.studyUnitId))
    .limit(1);
  if (!unit) return null;

  const wordCount = countWords(params.summaryMarkdown);
  const recallCount = countFilledRecallAnswers(params.activeRecallAnswers);
  const noteValid = wordCount >= 30 || recallCount >= 2;

  await db
    .insert(userStudyNotes)
    .values({
      userId,
      studyUnitId: params.studyUnitId,
      title: params.title.trim() || unit.code,
      summaryMarkdown: params.summaryMarkdown,
      activeRecallAnswers: params.activeRecallAnswers,
      keyTakeaways: params.keyTakeaways ?? [],
      wordCount,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userStudyNotes.userId, userStudyNotes.studyUnitId],
      set: {
        title: params.title.trim() || unit.code,
        summaryMarkdown: params.summaryMarkdown,
        activeRecallAnswers: params.activeRecallAnswers,
        keyTakeaways: params.keyTakeaways ?? [],
        wordCount,
        updatedAt: now,
      },
    });

  await db
    .insert(userStudyProgress)
    .values({
      userId,
      studyUnitId: params.studyUnitId,
      status: 'in_progress',
      noteCompletedAt: noteValid ? now : null,
      lastInteractedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userStudyProgress.userId, userStudyProgress.studyUnitId],
      set: {
        noteCompletedAt: noteValid ? now : null,
        lastInteractedAt: now,
        updatedAt: now,
      },
    });

  const status = await recomputeAndSaveUnitStatus(db, userId, params.studyUnitId, now);

  await recordLearningEvent(db, {
    eventType: 'study_note_saved',
    userId,
    entity: { studyUnitId: unit.id, unitCode: unit.code },
    result: { wordCount, recallCount, status },
  });

  return {
    studyUnitId: params.studyUnitId,
    wordCount,
    recallCount,
    noteValid,
    status,
    updatedAt: now.toISOString(),
  };
}

/**
 * Called after each qualified practice response or profile change to keep the
 * adaptive daily schedule synchronized in real time.
 */
export async function syncUnitValidationForSkill(
  db: Database,
  userId: string,
  skillId: string
) {
  const linkedUnits = await db
    .select({ id: studyUnits.id })
    .from(studyUnits)
    .where(eq(studyUnits.skillId, skillId));

  for (const u of linkedUnits) {
    await recomputeAndSaveUnitStatus(db, userId, u.id);
  }
  await getTodayStudyPlan(db, userId, { forceRecalculate: true });
}

export async function createStudyAnnotation(
  db: Database,
  userId: string,
  params: {
    studyUnitId: string;
    blockId: string;
    kind: 'highlight' | 'underline' | 'pin' | 'comment';
    color: 'amber' | 'olive' | 'crimson';
    startOffset: number;
    endOffset: number;
    selectedText: string;
    commentText: string | null;
  }
) {
  const [unit] = await db
    .select({ id: studyUnits.id })
    .from(studyUnits)
    .where(eq(studyUnits.id, params.studyUnitId))
    .limit(1);
  if (!unit) return null;

  const now = new Date();
  const [created] = await db
    .insert(userStudyAnnotations)
    .values({
      userId,
      studyUnitId: params.studyUnitId,
      blockId: params.blockId,
      kind: params.kind,
      color: params.color,
      startOffset: params.startOffset,
      endOffset: params.endOffset,
      selectedText: params.selectedText.trim().slice(0, 2000),
      commentText: params.commentText?.trim() || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!created) return null;
  return {
    id: created.id,
    studyUnitId: created.studyUnitId,
    blockId: created.blockId,
    kind: created.kind,
    color: created.color,
    startOffset: created.startOffset,
    endOffset: created.endOffset,
    selectedText: created.selectedText,
    commentText: created.commentText,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function updateStudyAnnotation(
  db: Database,
  userId: string,
  annotationId: string,
  patch: {
    color?: 'amber' | 'olive' | 'crimson';
    commentText?: string | null;
    kind?: 'highlight' | 'underline' | 'pin' | 'comment';
  }
) {
  const now = new Date();
  const [updated] = await db
    .update(userStudyAnnotations)
    .set({
      ...(patch.color ? { color: patch.color } : {}),
      ...(patch.kind ? { kind: patch.kind } : {}),
      ...(patch.commentText !== undefined
        ? { commentText: patch.commentText?.trim() || null }
        : {}),
      updatedAt: now,
    })
    .where(
      and(
        eq(userStudyAnnotations.id, annotationId),
        eq(userStudyAnnotations.userId, userId)
      )
    )
    .returning();

  if (!updated) return null;
  return {
    id: updated.id,
    studyUnitId: updated.studyUnitId,
    blockId: updated.blockId,
    kind: updated.kind,
    color: updated.color,
    startOffset: updated.startOffset,
    endOffset: updated.endOffset,
    selectedText: updated.selectedText,
    commentText: updated.commentText,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteStudyAnnotation(
  db: Database,
  userId: string,
  annotationId: string
): Promise<boolean> {
  const [deleted] = await db
    .delete(userStudyAnnotations)
    .where(
      and(
        eq(userStudyAnnotations.id, annotationId),
        eq(userStudyAnnotations.userId, userId)
      )
    )
    .returning({ id: userStudyAnnotations.id });
  return Boolean(deleted);
}
