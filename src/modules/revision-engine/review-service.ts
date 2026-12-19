import { and, desc, eq, inArray, lte } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  attemptResponses,
  errorDiagnoses,
  questionSkillMap,
  questionVersions,
  questions,
  reviewStates,
  skills,
  subjects,
  subtopics,
  topics,
} from '@/db/schema';
import {
  type CandidateQuestion,
  type SelectedReviewQuestion,
  type UserQuestionHistory,
  selectReviewQuestionForSkill,
} from './queue-selector';

export interface ReviewQueueItem {
  skillId: string;
  skillCode: string;
  skillName: string;
  subjectId: string;
  subjectName: string;
  dueAt: string;
  overdueDays: number;
  lapses: number;
  stability: number;
  fsrsState: 'new' | 'learning' | 'review' | 'relearning';
  reason: 'fsrs_due' | 'chute_e9_or_recurrence';
  selectedQuestion: SelectedReviewQuestion;
}

export interface TodayReviewQueue {
  dueCount: number;
  overdueCount: number;
  queue: ReviewQueueItem[];
}

export async function getTodayReviewQueue(
  db: Database,
  userId: string,
  options?: { limit?: number; subjectId?: string; now?: Date }
): Promise<TodayReviewQueue> {
  const now = options?.now ?? new Date();
  const limit = options?.limit ?? 15;

  const stateRows = await db
    .select({
      reviewState: reviewStates,
      skill: skills,
      subjectId: subjects.id,
      subjectName: subjects.name,
    })
    .from(reviewStates)
    .innerJoin(skills, eq(reviewStates.skillId, skills.id))
    .innerJoin(subtopics, eq(skills.subtopicId, subtopics.id))
    .innerJoin(topics, eq(subtopics.topicId, topics.id))
    .innerJoin(subjects, eq(topics.subjectId, subjects.id))
    .where(
      and(
        eq(reviewStates.userId, userId),
        lte(reviewStates.dueAt, now),
        options?.subjectId ? eq(subjects.id, options.subjectId) : undefined
      )
    )
    .orderBy(
      desc(reviewStates.lapses),
      reviewStates.dueAt,
      reviewStates.stability
    );

  // Also detect skills with recent E9 chutes even if dueAt is slightly in future
  const recentChuteRows = await db
    .select({
      skillId: questionSkillMap.skillId,
      skillCode: skills.code,
      skillName: skills.name,
      subjectId: subjects.id,
      subjectName: subjects.name,
    })
    .from(errorDiagnoses)
    .innerJoin(
      attemptResponses,
      eq(errorDiagnoses.responseId, attemptResponses.id)
    )
    .innerJoin(
      questionSkillMap,
      eq(attemptResponses.questionId, questionSkillMap.questionId)
    )
    .innerJoin(skills, eq(questionSkillMap.skillId, skills.id))
    .innerJoin(subtopics, eq(skills.subtopicId, subtopics.id))
    .innerJoin(topics, eq(subtopics.topicId, topics.id))
    .innerJoin(subjects, eq(topics.subjectId, subjects.id))
    .where(
      and(
        eq(errorDiagnoses.userId, userId),
        eq(errorDiagnoses.errorCode, 'E9'),
        options?.subjectId ? eq(subjects.id, options.subjectId) : undefined
      )
    )
    .limit(20);

  const dueSkillIds = new Set(stateRows.map((r) => r.skill.id));
  const extraChuteSkills = recentChuteRows.filter(
    (r) => !dueSkillIds.has(r.skillId)
  );

  const uniqueExtraMap = new Map(extraChuteSkills.map((s) => [s.skillId, s]));
  const allTargetSkillIds = Array.from(
    new Set([
      ...stateRows.map((r) => r.skill.id),
      ...Array.from(uniqueExtraMap.keys()),
    ])
  );

  if (allTargetSkillIds.length === 0) {
    return { dueCount: 0, overdueCount: 0, queue: [] };
  }

  const candidateRows = await db
    .select({
      skillId: questionSkillMap.skillId,
      questionId: questions.id,
      questionVersionId: questionVersions.id,
      stem: questionVersions.stem,
      subjectName: subjects.name,
      originType: questions.originType,
      boardName: questions.boardName,
    })
    .from(questionSkillMap)
    .innerJoin(questions, eq(questionSkillMap.questionId, questions.id))
    .innerJoin(subjects, eq(questions.subjectId, subjects.id))
    .innerJoin(
      questionVersions,
      and(
        eq(questionVersions.questionId, questions.id),
        eq(questionVersions.isCurrent, true)
      )
    )
    .where(
      and(
        inArray(questionSkillMap.skillId, allTargetSkillIds),
        eq(questions.status, 'published')
      )
    );

  const candidateQuestionIds = Array.from(
    new Set(candidateRows.map((c) => c.questionId))
  );

  const userHistoryRows =
    candidateQuestionIds.length > 0
      ? await db
          .select({
            questionId: attemptResponses.questionId,
            answeredAt: attemptResponses.answeredAt,
            isCorrect: attemptResponses.isCorrect,
            confidenceLevel: attemptResponses.confidenceLevel,
          })
          .from(attemptResponses)
          .where(
            and(
              eq(attemptResponses.userId, userId),
              inArray(attemptResponses.questionId, candidateQuestionIds)
            )
          )
          .orderBy(desc(attemptResponses.answeredAt))
      : [];

  const historyByQuestion = new Map<string, UserQuestionHistory>();
  for (const h of userHistoryRows) {
    if (!historyByQuestion.has(h.questionId)) {
      historyByQuestion.set(h.questionId, {
        questionId: h.questionId,
        lastAnsweredAt: h.answeredAt,
        lastWasCorrect: h.isCorrect,
        lastWasChute: h.confidenceLevel <= 1,
      });
    }
  }

  const candidatesBySkill = new Map<string, CandidateQuestion[]>();
  for (const row of candidateRows) {
    const list = candidatesBySkill.get(row.skillId) ?? [];
    list.push({
      questionId: row.questionId,
      questionVersionId: row.questionVersionId,
      stem: row.stem,
      subjectName: row.subjectName,
      originType: row.originType,
      boardName: row.boardName,
    });
    candidatesBySkill.set(row.skillId, list);
  }

  const queue: ReviewQueueItem[] = [];
  let overdueCount = 0;

  for (const row of stateRows) {
    const overdueMs = now.getTime() - row.reviewState.dueAt.getTime();
    const overdueDays = Math.max(0, Math.floor(overdueMs / 86400000));
    if (overdueDays >= 1) overdueCount += 1;

    const candidates = candidatesBySkill.get(row.skill.id) ?? [];
    const selected = selectReviewQuestionForSkill(
      candidates,
      Array.from(historyByQuestion.values())
    );
    if (!selected) continue;

    queue.push({
      skillId: row.skill.id,
      skillCode: row.skill.code,
      skillName: row.skill.name,
      subjectId: row.subjectId,
      subjectName: row.subjectName,
      dueAt: row.reviewState.dueAt.toISOString(),
      overdueDays,
      lapses: row.reviewState.lapses,
      stability: row.reviewState.stability,
      fsrsState: row.reviewState.fsrsState,
      reason: 'fsrs_due',
      selectedQuestion: selected,
    });
  }

  for (const extra of uniqueExtraMap.values()) {
    const candidates = candidatesBySkill.get(extra.skillId) ?? [];
    const selected = selectReviewQuestionForSkill(
      candidates,
      Array.from(historyByQuestion.values())
    );
    if (!selected) continue;

    queue.push({
      skillId: extra.skillId,
      skillCode: extra.skillCode,
      skillName: extra.skillName,
      subjectId: extra.subjectId,
      subjectName: extra.subjectName,
      dueAt: now.toISOString(),
      overdueDays: 0,
      lapses: 0,
      stability: 0,
      fsrsState: 'learning',
      reason: 'chute_e9_or_recurrence',
      selectedQuestion: selected,
    });
  }

  return {
    dueCount: queue.length,
    overdueCount,
    queue: queue.slice(0, limit),
  };
}
