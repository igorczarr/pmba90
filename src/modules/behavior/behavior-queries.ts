import { and, desc, eq } from 'drizzle-orm';
import type { Database } from '@/db';
import { recommendationLogs } from '@/db/schema';
import {
  getSkillCandidatesForNba,
  loadCoreBehaviorState,
  syncAchievementsAndMissions,
} from './behavior-service';
import { buildDailyBriefing } from './daily-briefing';
import { buildNextBestAction } from './next-best-action';
import { toBahiaDateKey, toBahiaIsoWeekKey } from './streak';

export async function getCommandCenterData(
  db: Database,
  userId: string,
  requestedMinutes?: number
) {
  const now = new Date();
  const state = await loadCoreBehaviorState(db, userId, now);
  const missions = await syncAchievementsAndMissions(db, userId, state, now);

  const duration =
    requestedMinutes && [5, 10, 20, 40].includes(requestedMinutes)
      ? requestedMinutes
      : state.profile.dailyMinutesTarget <= 15
        ? 10
        : state.profile.dailyMinutesTarget <= 30
          ? 20
          : 40;

  const candidates = await getSkillCandidatesForNba(db, userId, state, now);
  const nba = buildNextBestAction(candidates, duration);

  // Reuse recent presented recommendation for same duration (avoid spamming logs)
  const [recentRec] = await db
    .select()
    .from(recommendationLogs)
    .where(
      and(
        eq(recommendationLogs.userId, userId),
        eq(recommendationLogs.durationMinutes, nba.durationMinutes),
        eq(recommendationLogs.outcome, 'presented')
      )
    )
    .orderBy(desc(recommendationLogs.createdAt))
    .limit(1);

  let recommendationId = recentRec?.id;
  if (!recentRec || now.getTime() - recentRec.createdAt.getTime() > 30 * 60000) {
    const [created] = await db
      .insert(recommendationLogs)
      .values({
        userId,
        durationMinutes: nba.durationMinutes,
        blocks: nba.blocks,
        rationale: nba.rationale,
        scoreBreakdown: nba.scoreBreakdown,
        outcome: 'presented',
      })
      .returning({ id: recommendationLogs.id });
    recommendationId = created?.id;
  }

  const dailyStudyTarget = state.profile.dailyMinutesTarget;
  const dailyNovelTarget = state.profile.dailyQuestionsTarget;
  const dailyReviewTarget = Math.max(
    1,
    state.overview.pendingReviewsToday + state.todayStats.reviewsCompletedCount
  );

  const prioritySkills = state.heatmapSkills
    .filter((s) => s.state !== 'nao_diagnosticada')
    .sort((a, b) => (a.reliableAccuracy ?? 1) - (b.reliableAccuracy ?? 1))
    .slice(0, 5);

  const todayKey = toBahiaDateKey(now);
  const weekKey = toBahiaIsoWeekKey(now);
  const dailyBriefing = buildDailyBriefing({
    dateKey: todayKey,
    overview: state.overview,
    todayStats: state.todayStats,
    heatmapSkills: state.heatmapSkills,
    errorIntelligence: state.errorIntelligence,
    expectedBySubjectMap: state.expectedBySubjectMap,
  });

  return {
    profile: state.profile,
    dailyBriefing,
    dailyIndicators: {
      study: {
        current: state.todayStats.studyMinutes,
        target: dailyStudyTarget,
        pct: Math.min(100, Math.round((state.todayStats.studyMinutes / Math.max(1, dailyStudyTarget)) * 100)),
      },
      precision: {
        current: state.todayStats.novelReliableCount,
        target: dailyNovelTarget,
        accuracyPct:
          state.todayStats.novelReliableCount > 0
            ? Math.round(
                (state.todayStats.novelCorrectCount /
                  state.todayStats.novelReliableCount) *
                  100
              )
            : null,
        pct: Math.min(
          100,
          Math.round(
            (state.todayStats.novelReliableCount / Math.max(1, dailyNovelTarget)) *
              100
          )
        ),
      },
      retention: {
        current: state.todayStats.reviewsCompletedCount,
        target: state.overview.pendingReviewsToday === 0 && state.todayStats.reviewsCompletedCount === 0
          ? 0
          : dailyReviewTarget,
        pending: state.overview.pendingReviewsToday,
        pct:
          state.overview.pendingReviewsToday === 0
            ? state.todayStats.reviewsCompletedCount > 0
              ? 100
              : 0
            : Math.min(
                100,
                Math.round(
                  (state.todayStats.reviewsCompletedCount / dailyReviewTarget) * 100
                )
              ),
      },
    },
    streak: {
      currentStreak: state.streak.currentStreak,
      longestStreak: state.streak.longestStreak,
      todayValid: state.streak.todayValid,
      todayStudied: state.streak.todayStudied,
      todayPracticed: state.streak.todayPracticed,
      todayStudyCount: state.streak.todayStudyCount,
      todayQualifiedCount: state.streak.todayQualifiedCount,
      todayTargetForStreak: state.streak.todayTargetForStreak,
      todayIsScheduledRest: state.streak.todayIsScheduledRest,
      nextMilestone: state.streak.nextMilestone,
      activeLearningDays30d: state.streak.activeLearningDays30d,
      totalStudiedDays90d: state.streak.totalStudiedDays90d,
      totalPracticedDays90d: state.streak.totalPracticedDays90d,
      totalBothDays90d: state.streak.totalBothDays90d,
      recentDays14d: state.streak.dailyHeatmap90d.slice(-14),
    },
    gamification: {
      totalXp: state.totalXp,
      level: state.levelProgress.current,
      nextLevel: state.levelProgress.next,
      xpProgressPct: state.levelProgress.xpProgressPct,
    },
    readiness: state.readiness,
    regionalSummary: {
      isConfigured: state.regionalReadiness.isConfigured,
      regionCode: state.regionalReadiness.cutoff.regionCode,
      regionName: state.regionalReadiness.cutoff.regionName,
      gender: state.regionalReadiness.cutoff.gender,
      modality: state.regionalReadiness.cutoff.modality,
      verdictCode: state.regionalReadiness.verdictCode,
      verdictLabel: state.regionalReadiness.verdictLabel,
      projectedObjectiveScore: state.regionalReadiness.projectedObjectiveScore,
      calibratedObjectiveCutoff:
        state.regionalReadiness.hybridCutoff.calibratedObjectiveCutoff,
      tacticalTargetScore:
        state.regionalReadiness.hybridCutoff.tacticalTargetScore,
      gapToCutoff: state.regionalReadiness.gapToCutoff,
      cohortMode: state.regionalReadiness.hybridCutoff.mode,
      cohortSampleSize: state.regionalReadiness.hybridCutoff.cohortSampleSize,
    },
    availableRegions: state.regionalReadiness.isConfigured
      ? []
      : state.availableRegions,
    recommendation: {
      id: recommendationId ?? '',
      durationMinutes: nba.durationMinutes,
      totalQuestions: nba.totalQuestions,
      blocks: nba.blocks,
      rationale: nba.rationale,
      alternative: nba.alternative,
    },
    activeMissions: missions
      .filter(
        (m) =>
          m.status !== 'expired' &&
          (m.periodKey === todayKey ||
            m.periodKey === weekKey ||
            m.scope === 'mastery')
      )
      .slice(0, 3)
      .map((m) => ({
        id: m.id,
        scope: m.scope,
        title: m.title,
        description: m.description,
        currentCount: m.currentCount,
        targetCount: m.targetCount,
        xpReward: m.xpReward,
        status: m.status,
      })),
    prioritySkills,
    totalResponses: state.overview.totalResponses,
    reliableUnseenAccuracy: state.overview.reliableUnseenAccuracy,
    unseenChutesCount: state.overview.unseenChutesCount,
    pendingReviewsToday: state.overview.pendingReviewsToday,
  };
}

export async function getMissionsHubData(db: Database, userId: string) {
  const now = new Date();
  const state = await loadCoreBehaviorState(db, userId, now);
  const missions = await syncAchievementsAndMissions(db, userId, state, now);

  return {
    profile: state.profile,
    streak: {
      currentStreak: state.streak.currentStreak,
      longestStreak: state.streak.longestStreak,
      todayValid: state.streak.todayValid,
      todayStudied: state.streak.todayStudied,
      todayPracticed: state.streak.todayPracticed,
      todayStudyCount: state.streak.todayStudyCount,
      todayQualifiedCount: state.streak.todayQualifiedCount,
      todayTargetForStreak: state.streak.todayTargetForStreak,
      todayIsScheduledRest: state.streak.todayIsScheduledRest,
      achievedMilestones: state.streak.achievedMilestones,
      nextMilestone: state.streak.nextMilestone,
      activeLearningDays30d: state.streak.activeLearningDays30d,
      totalStudiedDays90d: state.streak.totalStudiedDays90d,
      totalPracticedDays90d: state.streak.totalPracticedDays90d,
      totalBothDays90d: state.streak.totalBothDays90d,
      totalActiveDays90d: state.streak.totalActiveDays90d,
      dailyHeatmap90d: state.streak.dailyHeatmap90d,
    },
    missions: missions.map((m) => ({
      id: m.id,
      scope: m.scope,
      title: m.title,
      description: m.description,
      currentCount: m.currentCount,
      targetCount: m.targetCount,
      xpReward: m.xpReward,
      status: m.status,
      periodKey: m.periodKey,
    })),
    totalXp: state.totalXp,
    levelProgress: state.levelProgress,
    achievements: state.achievements,
    recentXp: state.recentXp,
  };
}

export async function getPerformanceCenterData(db: Database, userId: string) {
  const state = await loadCoreBehaviorState(db, userId);

  const dominatedCount = state.heatmapSkills.filter(
    (s) => s.state === 'dominada'
  ).length;
  const consolidatedCount = state.heatmapSkills.filter(
    (s) => s.state === 'consolidada'
  ).length;

  return {
    northStar: {
      retainedMasteryGains: dominatedCount,
      consolidatedSkills: consolidatedCount,
      totalSkills: state.heatmapSkills.length,
    },
    readiness: state.readiness,
    regionalReadiness: state.regionalReadiness,
    availableRegions: state.availableRegions,
    overview: state.overview,
    streak: state.streak,
    retentionWindows: state.retentionWindows,
    overallRetentionRate: state.overallRetentionRate,
    heatmapSkills: state.heatmapSkills,
    errorIntelligence: state.errorIntelligence,
    dimensions: {
      knowledgePct:
        state.heatmapSkills.length > 0
          ? Math.round(
              ((consolidatedCount + dominatedCount) /
                state.heatmapSkills.length) *
                100
            )
          : 0,
      precisionPct:
        state.overview.reliableUnseenAccuracy !== null
          ? Math.round(state.overview.reliableUnseenAccuracy * 100)
          : null,
      retentionPct:
        state.overallRetentionRate !== null
          ? Math.round(state.overallRetentionRate * 100)
          : null,
      avgSeconds: state.overview.averageDurationSeconds,
      consistencyDays30d: state.streak.activeLearningDays30d,
    },
  };
}
