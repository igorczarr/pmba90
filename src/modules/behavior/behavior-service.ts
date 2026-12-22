import { and, desc, eq, inArray, lte, ne, or, sql } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  achievementAwards,
  attemptResponses,
  attempts,
  errorDiagnoses,
  learningEvents,
  missionRecords,
  questionSkillMap,
  questions,
  reviewEvents,
  reviewStates,
  skills,
  studyUnits,
  subjects,
  subtopics,
  topics,
  userStudyProfiles,
  userStudyProgress,
  xpLedger,
} from '@/db/schema';
import type { ErrorCode } from '@/modules/learning-engine/error-classifier';
import {
  getUserAnalyticsOverview,
  getUserSkillDiagnostics,
} from '@/modules/analytics/analytics-service';
import { recordLearningEvent } from './events';
import {
  type EvaluatedAchievement,
  type LearnerProgressSnapshot,
  type LevelProgressResult,
  awardXpIfNew,
  evaluateAchievements,
  evaluatePedagogicalLevel,
  recordAchievementIfNew,
} from './gamification';
import {
  type CompetencyHeatmapItem,
  type ErrorIntelligenceSummary,
  type ReadinessIndexResult,
  type RetentionWindowRow,
  classifyCompetencyState,
  computeErrorIntelligence,
  computeReadinessIndex,
  computeRetentionWindows,
} from './performance-intelligence';
import { PROFILE_PRESETS, type StudyProfileTier } from './profile-schema';
import {
  type RegionOptionDTO,
  resolveRegionalCutoffContext,
} from './regional-queries';
import {
  type CandidateGender,
  type CompetitionModality,
  type RegionalReadinessReport,
  evaluateRegionalReadiness,
} from './regional-readiness';
import {
  type StreakStudyInput,
  type StreakSummary,
  computeStreakAndHeatmap,
  countWeeklyNovelReliable,
  toBahiaDateKey,
  toBahiaIsoWeekKey,
} from './streak';

export interface StudyProfileDTO {
  userId: string;
  profileTier: StudyProfileTier;
  dailyMinutesTarget: number;
  dailyQuestionsTarget: number;
  weeklyDaysTarget: number;
  scheduledRestWeekday: number | null;
  targetRegionCode: string | null;
  targetGender: CandidateGender | null;
  targetModality: CompetitionModality | null;
  implementationIntentions: Array<{
    id: string;
    trigger: string;
    action: string;
    durationMinutes: number;
  }>;
}

export async function getOrCreateStudyProfile(
  db: Database,
  userId: string
): Promise<StudyProfileDTO> {
  const [existing] = await db
    .select()
    .from(userStudyProfiles)
    .where(eq(userStudyProfiles.userId, userId))
    .limit(1);

  if (existing) {
    return {
      userId: existing.userId,
      profileTier: existing.profileTier,
      dailyMinutesTarget: existing.dailyMinutesTarget,
      dailyQuestionsTarget: existing.dailyQuestionsTarget,
      weeklyDaysTarget: existing.weeklyDaysTarget,
      scheduledRestWeekday: existing.scheduledRestWeekday,
      targetRegionCode: existing.targetRegionCode ?? null,
      targetGender: existing.targetGender ?? null,
      targetModality: existing.targetModality ?? null,
      implementationIntentions: existing.implementationIntentions ?? [],
    };
  }

  const preset = PROFILE_PRESETS.regular;
  await db
    .insert(userStudyProfiles)
    .values({
      userId,
      profileTier: preset.tier,
      dailyMinutesTarget: preset.dailyMinutesTarget,
      dailyQuestionsTarget: preset.dailyQuestionsTarget,
      weeklyDaysTarget: preset.weeklyDaysTarget,
      scheduledRestWeekday: 0, // Domingo padrão saudável (alterável pelo usuário)
      targetRegionCode: null,
      targetGender: null,
      targetModality: null,
      implementationIntentions: [],
    })
    .onConflictDoNothing();

  return {
    userId,
    profileTier: preset.tier,
    dailyMinutesTarget: preset.dailyMinutesTarget,
    dailyQuestionsTarget: preset.dailyQuestionsTarget,
    weeklyDaysTarget: preset.weeklyDaysTarget,
    scheduledRestWeekday: 0,
    targetRegionCode: null,
    targetGender: null,
    targetModality: null,
    implementationIntentions: [],
  };
}

export interface CoreUserBehaviorState {
  profile: StudyProfileDTO;
  overview: Awaited<ReturnType<typeof getUserAnalyticsOverview>>;
  skillDiagnostics: Awaited<ReturnType<typeof getUserSkillDiagnostics>>;
  streak: StreakSummary;
  heatmapSkills: CompetencyHeatmapItem[];
  retentionWindows: RetentionWindowRow[];
  overallRetentionRate: number | null;
  errorIntelligence: ErrorIntelligenceSummary;
  readiness: ReadinessIndexResult;
  regionalReadiness: RegionalReadinessReport;
  availableRegions: RegionOptionDTO[];
  totalXp: number;
  levelProgress: LevelProgressResult;
  achievements: EvaluatedAchievement[];
  snapshot: LearnerProgressSnapshot;
  todayStats: {
    studyMinutes: number;
    novelReliableCount: number;
    novelCorrectCount: number;
    reviewsCompletedCount: number;
    totalAnsweredToday: number;
  };
  weeklyStats: {
    weekKey: string;
    novelReliableCount: number;
  };
  reviewStateMap: Map<
    string,
    { dueAt: Date; lapses: number; reps: number; stability: number }
  >;
  expectedBySubjectMap: Map<string, number>;
  unseenAvailableBySkill: Map<string, number>;
  recentXp: Array<{
    id: string;
    sourceType: string;
    xpAmount: number;
    createdAt: string;
    metadata: Record<string, unknown> | null;
  }>;
}

export async function loadCoreBehaviorState(
  db: Database,
  userId: string,
  now = new Date()
): Promise<CoreUserBehaviorState> {
  const todayKey = toBahiaDateKey(now);

  const [
    profile,
    overview,
    skillDiagnostics,
    respRows,
    submittedExamRows,
    reviewStateRows,
    reviewEventRows,
    diagCountRows,
    xpSumRows,
    recentXpRows,
    awardRows,
    subjectRows,
    skillQuestionCounts,
    seenQuestionRows,
    studyProgressRows,
    studyEventRows,
    publishedUnitsRows,
    subjectErrorRows,
  ] = await Promise.all([
    getOrCreateStudyProfile(db, userId),
    getUserAnalyticsOverview(db, userId),
    getUserSkillDiagnostics(db, userId),
    db
      .select({
        questionId: attemptResponses.questionId,
        isCorrect: attemptResponses.isCorrect,
        isFirstSeen: attemptResponses.isFirstSeen,
        confidenceLevel: attemptResponses.confidenceLevel,
        durationSeconds: attemptResponses.durationSeconds,
        answeredAt: attemptResponses.answeredAt,
        attemptMode: attempts.mode,
      })
      .from(attemptResponses)
      .innerJoin(attempts, eq(attemptResponses.attemptId, attempts.id))
      .where(eq(attemptResponses.userId, userId)),
    db
      .select({
        submittedAt: attempts.submittedAt,
        resultSnapshot: attempts.resultSnapshot,
      })
      .from(attempts)
      .where(
        and(
          eq(attempts.userId, userId),
          eq(attempts.mode, 'exam'),
          eq(attempts.status, 'submitted')
        )
      ),
    db
      .select({
        skillId: reviewStates.skillId,
        dueAt: reviewStates.dueAt,
        lapses: reviewStates.lapses,
        reps: reviewStates.reps,
        stability: reviewStates.stability,
      })
      .from(reviewStates)
      .where(eq(reviewStates.userId, userId)),
    db
      .select({
        skillId: reviewEvents.skillId,
        fsrsRating: reviewEvents.fsrsRating,
        reviewedAt: reviewEvents.reviewedAt,
        previousDueAt: reviewEvents.previousDueAt,
      })
      .from(reviewEvents)
      .where(eq(reviewEvents.userId, userId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(errorDiagnoses)
      .where(
        and(
          eq(errorDiagnoses.userId, userId),
          eq(errorDiagnoses.confirmedByUser, true)
        )
      ),
    db
      .select({ total: sql<number>`coalesce(sum(${xpLedger.xpAmount}), 0)::int` })
      .from(xpLedger)
      .where(eq(xpLedger.userId, userId)),
    db
      .select({
        id: xpLedger.id,
        sourceType: xpLedger.sourceType,
        xpAmount: xpLedger.xpAmount,
        createdAt: xpLedger.createdAt,
        metadata: xpLedger.metadata,
      })
      .from(xpLedger)
      .where(eq(xpLedger.userId, userId))
      .orderBy(desc(xpLedger.createdAt))
      .limit(20),
    db
      .select({
        achievementCode: achievementAwards.achievementCode,
        awardedAt: achievementAwards.awardedAt,
      })
      .from(achievementAwards)
      .where(eq(achievementAwards.userId, userId)),
    db
      .select({
        id: subjects.id,
        expectedQuestionsCount: subjects.expectedQuestionsCount,
      })
      .from(subjects),
    db
      .select({
        skillId: questionSkillMap.skillId,
        questionId: questionSkillMap.questionId,
      })
      .from(questionSkillMap)
      .innerJoin(questions, eq(questionSkillMap.questionId, questions.id))
      .where(eq(questions.status, 'published')),
    db
      .select({ questionId: attemptResponses.questionId })
      .from(attemptResponses)
      .where(eq(attemptResponses.userId, userId)),
    db
      .select({
        lessonReadAt: userStudyProgress.lessonReadAt,
        noteCompletedAt: userStudyProgress.noteCompletedAt,
      })
      .from(userStudyProgress)
      .where(eq(userStudyProgress.userId, userId)),
    db
      .select({
        eventType: learningEvents.eventType,
        occurredAt: learningEvents.occurredAt,
        result: learningEvents.result,
      })
      .from(learningEvents)
      .where(
        and(
          eq(learningEvents.userId, userId),
          inArray(learningEvents.eventType, [
            'study_lesson_read',
            'study_note_saved',
          ])
        )
      ),
    db
      .select({
        slug: studyUnits.slug,
        subjectId: studyUnits.subjectId,
        skillId: studyUnits.skillId,
      })
      .from(studyUnits)
      .where(eq(studyUnits.status, 'published')),
    db
      .select({
        subjectId: questions.subjectId,
        errorCode: errorDiagnoses.errorCode,
      })
      .from(errorDiagnoses)
      .innerJoin(
        attemptResponses,
        eq(errorDiagnoses.responseId, attemptResponses.id)
      )
      .innerJoin(questions, eq(attemptResponses.questionId, questions.id))
      .where(
        and(
          eq(errorDiagnoses.userId, userId),
          eq(errorDiagnoses.confirmedByUser, true)
        )
      ),
  ]);

  const seenSet = new Set(seenQuestionRows.map((s) => s.questionId));
  const unseenAvailableBySkill = new Map<string, number>();
  for (const row of skillQuestionCounts) {
    if (!seenSet.has(row.questionId)) {
      unseenAvailableBySkill.set(
        row.skillId,
        (unseenAvailableBySkill.get(row.skillId) ?? 0) + 1
      );
    }
  }

  const expectedBySubjectMap = new Map<string, number>();
  for (const s of subjectRows) {
    expectedBySubjectMap.set(s.id, s.expectedQuestionsCount ?? 5);
  }

  const reviewStateMap = new Map(
    reviewStateRows.map((r) => [
      r.skillId,
      {
        dueAt: r.dueAt,
        lapses: r.lapses,
        reps: r.reps,
        stability: r.stability,
      },
    ])
  );

  // Today aggregates
  let todayDurationSec = 0;
  let todayNovelReliable = 0;
  let todayNovelCorrect = 0;
  let todayReviews = 0;
  let todayTotal = 0;
  for (const r of respRows) {
    if (toBahiaDateKey(r.answeredAt) !== todayKey) continue;
    todayTotal += 1;
    todayDurationSec += r.durationSeconds;
    if (r.isFirstSeen && r.confidenceLevel >= 2) {
      todayNovelReliable += 1;
      if (r.isCorrect) todayNovelCorrect += 1;
    }
    if (r.attemptMode === 'review') {
      todayReviews += 1;
    }
  }

  const validSubmittedExams = submittedExamRows
    .filter((e) => e.submittedAt !== null)
    .map((e) => ({ submittedAt: e.submittedAt! }));

  const studyActivities: StreakStudyInput[] = [];
  for (const row of studyProgressRows) {
    if (row.lessonReadAt) {
      studyActivities.push({ studiedAt: row.lessonReadAt, kind: 'lesson_read' });
    }
    if (row.noteCompletedAt) {
      studyActivities.push({
        studiedAt: row.noteCompletedAt,
        kind: 'note_saved',
      });
    }
  }
  for (const ev of studyEventRows) {
    if (ev.eventType === 'study_lesson_read') {
      studyActivities.push({ studiedAt: ev.occurredAt, kind: 'lesson_read' });
    } else if (ev.eventType === 'study_note_saved') {
      const resultObj = ev.result;
      const wordCount = Number(resultObj?.wordCount ?? 0);
      const recallCount = Number(resultObj?.recallCount ?? 0);
      if (wordCount >= 30 || recallCount >= 1) {
        studyActivities.push({ studiedAt: ev.occurredAt, kind: 'note_saved' });
      }
    }
  }

  const streak = computeStreakAndHeatmap({
    responses: respRows.map((r) => ({
      answeredAt: r.answeredAt,
      isFirstSeen: r.isFirstSeen,
      confidenceLevel: r.confidenceLevel,
      isCorrect: r.isCorrect,
      attemptMode: r.attemptMode,
    })),
    submittedExams: validSubmittedExams,
    studyActivities,
    scheduledRestWeekday: profile.scheduledRestWeekday,
    now,
  });

  const heatmapSkills: CompetencyHeatmapItem[] = skillDiagnostics.map((sk) => {
    const rs = reviewStateMap.get(sk.skillId);
    const state = classifyCompetencyState({
      unseenTotal: sk.unseenTotal,
      mastery: sk.mastery,
      fsrsReps: rs?.reps ?? 0,
      fsrsStability: rs?.stability ?? 0,
    });
    return {
      skillId: sk.skillId,
      skillCode: sk.skillCode,
      skillName: sk.skillName,
      subjectId: sk.subjectId,
      subjectName: sk.subjectName,
      area: sk.area,
      state,
      reliableAccuracy: sk.mastery.reliableAccuracy,
      sampleCurrent: sk.mastery.sampleProgress.current,
      sampleTarget: sk.mastery.sampleProgress.target,
      fsrsStability: rs?.stability ?? 0,
      lastAnsweredAt: null,
    };
  });

  const retentionWindows = computeRetentionWindows(
    reviewEventRows.map((e) => ({
      reviewedAt: e.reviewedAt,
      previousAnsweredAt: e.previousDueAt,
      fsrsRating: e.fsrsRating,
    }))
  );

  const retainedTotal = retentionWindows.reduce((a, w) => a + w.total, 0);
  const retainedSuccess = retentionWindows.reduce((a, w) => a + w.retained, 0);
  const overallRetentionRate =
    retainedTotal > 0 ? Number((retainedSuccess / retainedTotal).toFixed(4)) : null;

  const errorIntelligence = computeErrorIntelligence(overview.errorDistribution);

  // Weighted unseen accuracy by expectedQuestionsCount
  let weightSum = 0;
  let weightedAccSum = 0;
  for (const s of overview.bySubject) {
    if (s.reliableAccuracy === null) continue;
    const w = expectedBySubjectMap.get(s.subjectId) ?? 5;
    weightSum += w;
    weightedAccSum += s.reliableAccuracy * w;
  }
  const weightedUnseenAccuracy =
    weightSum > 0 ? Number((weightedAccSum / weightSum).toFixed(4)) : null;

  const bestExamPct = submittedExamRows.reduce<number | null>((best, ex) => {
    const snap = ex.resultSnapshot;
    if (!snap || snap.maxPossibleScore <= 0) return best;
    const pct = snap.simulatedScore / snap.maxPossibleScore;
    return best === null || pct > best ? pct : best;
  }, null);

  const consolidatedSkills = heatmapSkills.filter(
    (s) => s.state === 'consolidada' || s.state === 'dominada'
  );
  const dominatedSkills = heatmapSkills.filter((s) => s.state === 'dominada');
  const consolidatedSubjectsCount = new Set(
    consolidatedSkills.map((s) => s.subjectId)
  ).size;

  const regionalContext = await resolveRegionalCutoffContext(db, profile);

  const unitBySubjectMap = new Map<string, string>();
  for (const u of publishedUnitsRows) {
    if (!unitBySubjectMap.has(u.subjectId)) {
      unitBySubjectMap.set(u.subjectId, u.slug);
    }
  }

  const errorCountBySubject = new Map<string, Map<ErrorCode, number>>();
  for (const row of subjectErrorRows) {
    const code = row.errorCode as ErrorCode;
    const subMap = errorCountBySubject.get(row.subjectId) ?? new Map<ErrorCode, number>();
    subMap.set(code, (subMap.get(code) ?? 0) + 1);
    errorCountBySubject.set(row.subjectId, subMap);
  }

  const recentFullExamScores = submittedExamRows
    .filter((ex) => ex.submittedAt !== null && ex.resultSnapshot !== null)
    .sort((a, b) => (b.submittedAt!.getTime() - a.submittedAt!.getTime()))
    .filter(
      (ex) =>
        (ex.resultSnapshot?.totalQuestions ?? 0) >= 60 &&
        (ex.resultSnapshot?.maxPossibleScore ?? 0) > 0
    )
    .map((ex) =>
      Number(
        (
          (ex.resultSnapshot!.simulatedScore / ex.resultSnapshot!.maxPossibleScore) *
          100
        ).toFixed(2)
      )
    );

  const subjectStatsForReadiness = overview.bySubject.map((s) => {
    const errMap = errorCountBySubject.get(s.subjectId);
    let dominantErrorCode: ErrorCode | null = null;
    let maxErrCount = 0;
    if (errMap) {
      for (const [code, cnt] of errMap.entries()) {
        if (cnt > maxErrCount) {
          maxErrCount = cnt;
          dominantErrorCode = code;
        }
      }
    }
    const weakSkills = heatmapSkills
      .filter((sk) => sk.subjectId === s.subjectId && sk.state !== 'dominada' && sk.state !== 'consolidada')
      .sort((a, b) => (a.reliableAccuracy ?? 0) - (b.reliableAccuracy ?? 0))
      .slice(0, 2)
      .map((sk) => ({ skillCode: sk.skillCode, skillName: sk.skillName }));

    return {
      subjectId: s.subjectId,
      subjectName: s.subjectName,
      area: s.area,
      expectedQuestionsInExam: expectedBySubjectMap.get(s.subjectId) ?? 5,
      reliableUnseenTotal: s.unseenReliableTotal,
      reliableUnseenCorrect: s.unseenReliableCorrect,
      chutesCount: s.chutesCount,
      dominantErrorCode,
      prioritySkills: weakSkills,
      studyUnitSlug: unitBySubjectMap.get(s.subjectId) ?? null,
    };
  });

  const diagnosedSkillsCount = heatmapSkills.filter(
    (s) => s.state !== 'nao_diagnosticada'
  ).length;

  const regionalReadiness = evaluateRegionalReadiness({
    isConfigured: regionalContext.isConfigured,
    cutoff: regionalContext.cutoff,
    cohort: regionalContext.cohort,
    subjectStats: subjectStatsForReadiness,
    recentFullExamScores,
    totalSkills: heatmapSkills.length,
    diagnosedSkills: diagnosedSkillsCount,
    overallRetentionRate,
  });

  const readiness = computeReadinessIndex({
    totalSkills: heatmapSkills.length,
    diagnosedSkills: diagnosedSkillsCount,
    consolidatedOrDominatedSkills: consolidatedSkills.length,
    weightedUnseenAccuracy,
    retentionRate: overallRetentionRate,
    submittedExamsCount: submittedExamRows.length,
    bestExamPct,
    activeLearningDays30d: streak.activeLearningDays30d,
    weeklyDaysTarget: profile.weeklyDaysTarget,
    benchmarksOverride: [
      {
        score: 60,
        label: 'Mínimo edital',
        detail: 'Eliminatório SAEB 02/2022',
      },
      {
        score: regionalReadiness.hybridCutoff.calibratedObjectiveCutoff,
        label: `Corte ${regionalReadiness.cutoff.regionName}`,
        detail:
          regionalReadiness.hybridCutoff.mode === 'hybrid_calibrated'
            ? `Híbrido (peso turma ${regionalReadiness.hybridCutoff.platformWeightPct}%)`
            : 'Histórico oficial FCC 2023',
      },
      {
        score: regionalReadiness.hybridCutoff.tacticalTargetScore,
        label: 'Meta tática PMBA90',
        detail: 'Margem de segurança competitiva',
      },
    ],
  });

  // Detect simple resilience: had gap >= 2 empty days followed by valid streak today
  const recentWindow = streak.dailyHeatmap90d.slice(-30);
  let sawGap = false;
  let sawValidBeforeGap = false;
  let resilienceResumed = false;
  for (const d of recentWindow) {
    if (d.status === 'valid' && !sawValidBeforeGap) sawValidBeforeGap = true;
    else if (d.status === 'empty' && sawValidBeforeGap) sawGap = true;
    else if (d.status === 'valid' && sawGap) {
      resilienceResumed = true;
      break;
    }
  }

  const totalXp = xpSumRows[0]?.total ?? 0;
  const snapshot: LearnerProgressSnapshot = {
    totalXp,
    unseenReliableTotal: overview.unseenReliableTotal,
    uniqueQuestions: overview.uniqueQuestions,
    reliableUnseenAccuracy: overview.reliableUnseenAccuracy,
    activeLearningDays30d: streak.activeLearningDays30d,
    longestStreak: streak.longestStreak,
    currentStreak: streak.currentStreak,
    consolidatedSkillsCount: consolidatedSkills.length,
    dominatedSkillsCount: dominatedSkills.length,
    consolidatedSubjectsCount,
    submittedExamsCount: submittedExamRows.length,
    diagnosedErrorsCount: diagCountRows[0]?.count ?? 0,
    completedReviewsCount: reviewEventRows.filter((e) => e.fsrsRating >= 3).length,
    resilienceResumed,
  };

  const levelProgress = evaluatePedagogicalLevel(snapshot);
  const awardedMap = new Map(
    awardRows.map((a) => [a.achievementCode, a.awardedAt])
  );
  const achievements = evaluateAchievements(snapshot, awardedMap);

  return {
    profile,
    overview,
    skillDiagnostics,
    streak,
    heatmapSkills,
    retentionWindows,
    overallRetentionRate,
    errorIntelligence,
    readiness,
    regionalReadiness,
    availableRegions: regionalContext.availableRegions,
    totalXp,
    levelProgress,
    achievements,
    snapshot,
    todayStats: {
      studyMinutes: Math.round(todayDurationSec / 60),
      novelReliableCount: todayNovelReliable,
      novelCorrectCount: todayNovelCorrect,
      reviewsCompletedCount: todayReviews,
      totalAnsweredToday: todayTotal,
    },
    weeklyStats: {
      weekKey: toBahiaIsoWeekKey(now),
      novelReliableCount: countWeeklyNovelReliable(respRows, now),
    },
    reviewStateMap,
    expectedBySubjectMap,
    unseenAvailableBySkill,
    recentXp: recentXpRows.map((x) => ({
      id: x.id,
      sourceType: x.sourceType,
      xpAmount: x.xpAmount,
      createdAt: x.createdAt.toISOString(),
      metadata: x.metadata ?? null,
    })),
  };
}

export async function syncAchievementsAndMissions(
  db: Database,
  userId: string,
  state: CoreUserBehaviorState,
  now = new Date()
) {
  // Persist newly unlocked achievements
  for (const ach of state.achievements) {
    if (ach.unlocked && !ach.awardedAt) {
      await recordAchievementIfNew(db, {
        userId,
        achievementCode: ach.code,
        evidence: { current: ach.current, target: ach.target },
      });
    }
  }

  const todayKey = toBahiaDateKey(now);
  const weekKey = state.weeklyStats.weekKey;

  // Expire stale daily/weekly active missions from previous periods (including legacy W-YYYY-MM-* keys)
  await db
    .update(missionRecords)
    .set({ status: 'expired' })
    .where(
      and(
        eq(missionRecords.userId, userId),
        eq(missionRecords.status, 'active'),
        or(
          and(
            eq(missionRecords.scope, 'daily'),
            ne(missionRecords.periodKey, todayKey)
          ),
          and(
            eq(missionRecords.scope, 'weekly'),
            ne(missionRecords.periodKey, weekKey)
          )
        )
      )
    );

  const [firstCriticalSkill] = state.heatmapSkills.filter(
    (s) => s.state === 'critica'
  );
  const weakestSubject = [...state.overview.bySubject].sort(
    (a, b) => (a.reliableAccuracy ?? 1) - (b.reliableAccuracy ?? 1)
  )[0];

  const desiredMissions = [
    {
      periodKey: todayKey,
      scope: 'daily' as const,
      missionType: 'daily_novel_warmup',
      title: 'Aquecimento diário',
      description: `Resolver ${Math.min(10, state.profile.dailyQuestionsTarget)} questões inéditas com segurança hoje.`,
      targetCount: Math.min(10, state.profile.dailyQuestionsTarget),
      currentCount: state.todayStats.novelReliableCount,
      xpReward: 50,
    },
    {
      periodKey: weekKey,
      scope: 'weekly' as const,
      missionType: 'weekly_precision_50',
      title: 'Meta semanal de precisão',
      description:
        weakestSubject
          ? `Concluir 25 questões inéditas na semana, priorizando ${weakestSubject.subjectName}.`
          : 'Concluir 25 questões inéditas com segurança nesta semana.',
      targetCount: 25,
      currentCount: Math.min(25, state.weeklyStats.novelReliableCount),
      xpReward: 150,
    },
    {
      periodKey: 'mastery-active',
      scope: 'mastery' as const,
      missionType: 'mastery_consolidate_skill',
      title: firstCriticalSkill
        ? `Recuperar ${firstCriticalSkill.skillName}`
        : 'Consolidar primeira habilidade',
      description: firstCriticalSkill
        ? `Atingir 80% em 20 inéditas de ${firstCriticalSkill.skillName}.`
        : 'Consolidar 1 habilidade do edital com 20 inéditas em 3 sessões.',
      targetCount: firstCriticalSkill ? 20 : 1,
      currentCount: firstCriticalSkill
        ? firstCriticalSkill.sampleCurrent
        : state.snapshot.consolidatedSkillsCount,
      xpReward: 200,
    },
  ];

  for (const m of desiredMissions) {
    await db
      .insert(missionRecords)
      .values({
        userId,
        periodKey: m.periodKey,
        scope: m.scope,
        missionType: m.missionType,
        title: m.title,
        description: m.description,
        targetCount: m.targetCount,
        currentCount: m.currentCount,
        xpReward: m.xpReward,
        status: m.currentCount >= m.targetCount ? 'completed' : 'active',
        completedAt: m.currentCount >= m.targetCount ? now : null,
      })
      .onConflictDoNothing();

    const [existing] = await db
      .select()
      .from(missionRecords)
      .where(
        and(
          eq(missionRecords.userId, userId),
          eq(missionRecords.periodKey, m.periodKey),
          eq(missionRecords.missionType, m.missionType)
        )
      )
      .limit(1);

    if (!existing) continue;

    const nowCompleted = m.currentCount >= m.targetCount;
    const becameCompleted = existing.status === 'active' && nowCompleted;

    if (
      existing.currentCount !== m.currentCount ||
      becameCompleted ||
      existing.title !== m.title
    ) {
      await db
        .update(missionRecords)
        .set({
          title: m.title,
          description: m.description,
          currentCount: m.currentCount,
          status: nowCompleted ? 'completed' : existing.status,
          completedAt: becameCompleted ? now : existing.completedAt,
        })
        .where(eq(missionRecords.id, existing.id));
    }

    if (nowCompleted) {
      const awarded = await awardXpIfNew(db, {
        userId,
        sourceType: 'mission_completed',
        sourceRefId: existing.id,
        xpAmount: existing.xpReward,
        idempotencyKey: `mission:${existing.id}`,
        metadata: { title: existing.title, scope: existing.scope },
      });
      if (awarded) {
        await recordLearningEvent(db, {
          eventType: 'mission_completed',
          userId,
          entity: { missionId: existing.id, scope: existing.scope },
          result: { xpAwarded: existing.xpReward },
          idempotencyKey: `ev:mission:${existing.id}`,
        });
      }
    }
  }

  return db
    .select()
    .from(missionRecords)
    .where(eq(missionRecords.userId, userId))
    .orderBy(desc(missionRecords.createdAt))
    .limit(12);
}

export async function getSkillCandidatesForNba(
  db: Database,
  userId: string,
  state: CoreUserBehaviorState,
  now = new Date()
) {
  const dueRows = await db
    .select({
      skillId: reviewStates.skillId,
      dueAt: reviewStates.dueAt,
      lapses: reviewStates.lapses,
    })
    .from(reviewStates)
    .innerJoin(skills, eq(reviewStates.skillId, skills.id))
    .innerJoin(subtopics, eq(skills.subtopicId, subtopics.id))
    .innerJoin(topics, eq(subtopics.topicId, topics.id))
    .innerJoin(subjects, eq(topics.subjectId, subjects.id))
    .where(
      and(eq(reviewStates.userId, userId), lte(reviewStates.dueAt, now))
    );
  const dueMap = new Map(dueRows.map((d) => [d.skillId, d]));

  return state.skillDiagnostics.map((sk) => {
    const due = dueMap.get(sk.skillId);
    const overdueDays = due
      ? Math.max(0, Math.floor((now.getTime() - due.dueAt.getTime()) / 86400000))
      : 0;
    return {
      skillId: sk.skillId,
      skillCode: sk.skillCode,
      skillName: sk.skillName,
      subjectId: sk.subjectId,
      subjectName: sk.subjectName,
      expectedQuestionsInExam:
        state.expectedBySubjectMap.get(sk.subjectId) ?? 5,
      unseenAvailable: state.unseenAvailableBySkill.get(sk.skillId) ?? 0,
      unseenReliableTotal: sk.mastery.sampleProgress.current,
      reliableAccuracy: sk.mastery.reliableAccuracy,
      recentRecurrenceRate: sk.recentRecurrenceRate,
      chutesCount: sk.unseenChutesCount,
      isDueForReview: Boolean(due),
      overdueDays,
      lapses: due?.lapses ?? 0,
      masteryStatus: sk.mastery.status,
    };
  });
}
