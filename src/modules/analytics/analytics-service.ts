import { and, eq, gte, inArray, lte } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  attemptResponses,
  errorDiagnoses,
  questionSkillMap,
  questions,
  reviewStates,
  skills,
  subjects,
  subtopics,
  topics,
} from '@/db/schema';
import type { ErrorCode } from '@/modules/learning-engine/error-classifier';
import {
  type SkillMasteryEvaluation,
  evaluateSkillMastery,
} from '@/modules/learning-engine/mastery-evaluator';
import {
  type OverviewMetrics,
  type ResponseMetricRow,
  computeOverviewMetrics,
} from './metrics';

export interface OverviewWithReviews extends OverviewMetrics {
  pendingReviewsToday: number;
}

export interface SkillDiagnosticItem {
  skillId: string;
  skillCode: string;
  skillName: string;
  subjectId: string;
  subjectName: string;
  area: 'general' | 'specific';
  unseenTotal: number;
  unseenChutesCount: number;
  distinctSessionCount: number;
  recentRecurrenceRate: number;
  topErrorCode: ErrorCode | null;
  mastery: SkillMasteryEvaluation;
}

export async function getUserAnalyticsOverview(
  db: Database,
  userId: string,
  windowDays?: number
): Promise<OverviewWithReviews> {
  const since =
    windowDays && windowDays > 0
      ? new Date(Date.now() - windowDays * 86400000)
      : undefined;

  const respRows = await db
    .select({
      responseId: attemptResponses.id,
      questionId: attemptResponses.questionId,
      subjectId: subjects.id,
      subjectName: subjects.name,
      area: subjects.area,
      isCorrect: attemptResponses.isCorrect,
      isFirstSeen: attemptResponses.isFirstSeen,
      confidenceLevel: attemptResponses.confidenceLevel,
      durationSeconds: attemptResponses.durationSeconds,
      answeredAt: attemptResponses.answeredAt,
    })
    .from(attemptResponses)
    .innerJoin(questions, eq(attemptResponses.questionId, questions.id))
    .innerJoin(subjects, eq(questions.subjectId, subjects.id))
    .where(
      and(
        eq(attemptResponses.userId, userId),
        since ? gte(attemptResponses.answeredAt, since) : undefined
      )
    );

  const responseIds = respRows.map((r) => r.responseId);
  const diagRows =
    responseIds.length > 0
      ? await db
          .select({
            responseId: errorDiagnoses.responseId,
            errorCode: errorDiagnoses.errorCode,
          })
          .from(errorDiagnoses)
          .where(inArray(errorDiagnoses.responseId, responseIds))
      : [];

  const diagMap = new Map<string, ErrorCode[]>();
  for (const d of diagRows) {
    const arr = diagMap.get(d.responseId) ?? [];
    arr.push(d.errorCode);
    diagMap.set(d.responseId, arr);
  }

  const metricRows: ResponseMetricRow[] = respRows.map((r) => ({
    questionId: r.questionId,
    subjectId: r.subjectId,
    subjectName: r.subjectName,
    area: r.area,
    isCorrect: r.isCorrect,
    isFirstSeen: r.isFirstSeen,
    confidenceLevel: r.confidenceLevel,
    durationSeconds: r.durationSeconds,
    answeredAt: r.answeredAt,
    errorCodes: diagMap.get(r.responseId) ?? [],
  }));

  const overview = computeOverviewMetrics(metricRows);

  const dueRows = await db
    .select({ id: reviewStates.id })
    .from(reviewStates)
    .where(
      and(
        eq(reviewStates.userId, userId),
        lte(reviewStates.dueAt, new Date())
      )
    );

  return {
    ...overview,
    pendingReviewsToday: dueRows.length,
  };
}

export async function getUserSkillDiagnostics(
  db: Database,
  userId: string,
  subjectId?: string
): Promise<SkillDiagnosticItem[]> {
  const allSkills = await db
    .select({
      skillId: skills.id,
      skillCode: skills.code,
      skillName: skills.name,
      masteryMinSample: skills.masteryMinSample,
      masteryMinAccuracy: skills.masteryMinAccuracy,
      subjectId: subjects.id,
      subjectName: subjects.name,
      area: subjects.area,
    })
    .from(skills)
    .innerJoin(subtopics, eq(skills.subtopicId, subtopics.id))
    .innerJoin(topics, eq(subtopics.topicId, topics.id))
    .innerJoin(subjects, eq(topics.subjectId, subjects.id))
    .where(subjectId ? eq(subjects.id, subjectId) : undefined);

  const respRows = await db
    .select({
      responseId: attemptResponses.id,
      attemptId: attemptResponses.attemptId,
      skillId: questionSkillMap.skillId,
      isCorrect: attemptResponses.isCorrect,
      isFirstSeen: attemptResponses.isFirstSeen,
      confidenceLevel: attemptResponses.confidenceLevel,
    })
    .from(attemptResponses)
    .innerJoin(
      questionSkillMap,
      eq(attemptResponses.questionId, questionSkillMap.questionId)
    )
    .where(eq(attemptResponses.userId, userId));

  const responseIds = Array.from(new Set(respRows.map((r) => r.responseId)));
  const diagRows =
    responseIds.length > 0
      ? await db
          .select({
            responseId: errorDiagnoses.responseId,
            errorCode: errorDiagnoses.errorCode,
          })
          .from(errorDiagnoses)
          .where(inArray(errorDiagnoses.responseId, responseIds))
      : [];

  const diagMap = new Map<string, ErrorCode[]>();
  for (const d of diagRows) {
    const arr = diagMap.get(d.responseId) ?? [];
    arr.push(d.errorCode);
    diagMap.set(d.responseId, arr);
  }

  return allSkills.map((sk) => {
    const skillResponses = respRows.filter((r) => r.skillId === sk.skillId);
    let unseenReliableTotal = 0;
    let unseenReliableCorrect = 0;
    let unseenChutesCount = 0;
    let totalIncorrect = 0;
    const distinctAttempts = new Set<string>();
    const errFreq = new Map<ErrorCode, number>();

    for (const r of skillResponses) {
      distinctAttempts.add(r.attemptId);
      const codes = diagMap.get(r.responseId) ?? [];
      for (const c of codes) {
        errFreq.set(c, (errFreq.get(c) ?? 0) + 1);
      }

      if (!r.isCorrect) {
        totalIncorrect += 1;
      }

      if (r.isFirstSeen) {
        const isChute = r.confidenceLevel <= 1 || codes.includes('E9');
        if (r.isCorrect && isChute) {
          unseenChutesCount += 1;
        } else {
          unseenReliableTotal += 1;
          if (r.isCorrect) unseenReliableCorrect += 1;
        }
      }
    }

    const recentRecurrenceRate =
      skillResponses.length > 0 ? totalIncorrect / skillResponses.length : 0;

    let topErrorCode: ErrorCode | null = null;
    let topCount = 0;
    for (const [code, count] of errFreq.entries()) {
      if (count > topCount) {
        topErrorCode = code;
        topCount = count;
      }
    }

    const mastery = evaluateSkillMastery({
      unseenReliableCorrect,
      unseenReliableTotal,
      unseenChutesCount,
      distinctSessionCount: distinctAttempts.size,
      recentRecurrenceRate,
      minSample: sk.masteryMinSample,
      minAccuracy: Number(sk.masteryMinAccuracy),
    });

    return {
      skillId: sk.skillId,
      skillCode: sk.skillCode,
      skillName: sk.skillName,
      subjectId: sk.subjectId,
      subjectName: sk.subjectName,
      area: sk.area,
      unseenTotal: unseenReliableTotal + unseenChutesCount,
      unseenChutesCount,
      distinctSessionCount: distinctAttempts.size,
      recentRecurrenceRate: Number(recentRecurrenceRate.toFixed(4)),
      topErrorCode,
      mastery,
    };
  });
}
