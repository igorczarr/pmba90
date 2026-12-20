export interface StreakResponseInput {
  answeredAt: Date;
  isFirstSeen: boolean;
  confidenceLevel: number;
  isCorrect: boolean;
  attemptMode: 'practice' | 'diagnostic' | 'exam' | 'review';
}

export interface StreakExamInput {
  submittedAt: Date;
}

export interface StreakStudyInput {
  studiedAt: Date;
  kind: 'lesson_read' | 'note_saved';
}

export type HeatmapDayStatus = 'empty' | 'partial' | 'valid' | 'rest';

export type HeatmapActivityKind =
  | 'both'
  | 'practiced'
  | 'studied'
  | 'partial'
  | 'rest'
  | 'empty';

export interface HeatmapDay {
  date: string; // YYYY-MM-DD in America/Bahia
  count: number;
  qualifiedCount: number;
  studyCount: number;
  studied: boolean;
  practiced: boolean;
  reliableAccuracy: number | null;
  status: HeatmapDayStatus;
  activityKind: HeatmapActivityKind;
}

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  todayValid: boolean;
  todayStudied: boolean;
  todayPracticed: boolean;
  todayStudyCount: number;
  todayQualifiedCount: number;
  todayTargetForStreak: number;
  todayIsScheduledRest: boolean;
  nextMilestone: number | null;
  achievedMilestones: number[];
  activeLearningDays30d: number;
  totalStudiedDays90d: number;
  totalPracticedDays90d: number;
  totalBothDays90d: number;
  totalActiveDays90d: number;
  dailyHeatmap90d: HeatmapDay[];
}

export const STREAK_MIN_QUALIFIED_PER_DAY = 5;
export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 90, 100, 180] as const;

const BAHIA_OFFSET_MS = -3 * 60 * 60 * 1000; // UTC-3 (sem horário de verão)

export function toBahiaDateKey(date: Date): string {
  const shifted = new Date(date.getTime() + BAHIA_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function weekdayFromKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)).getUTCDay();
}

export function isoWeekKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  const day = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function toBahiaIsoWeekKey(date: Date): string {
  return isoWeekKey(toBahiaDateKey(date));
}

export function countWeeklyNovelReliable(
  responses: Array<{
    answeredAt: Date;
    isFirstSeen: boolean;
    confidenceLevel: number;
  }>,
  now = new Date()
): number {
  const currentWeekKey = toBahiaIsoWeekKey(now);
  let count = 0;
  for (const r of responses) {
    if (!r.isFirstSeen || r.confidenceLevel < 2) continue;
    if (toBahiaIsoWeekKey(r.answeredAt) === currentWeekKey) {
      count += 1;
    }
  }
  return count;
}

interface DayAgg {
  count: number;
  qualifiedCount: number;
  studyCount: number;
  reliableTotal: number;
  reliableCorrect: number;
  hasSubmittedExam: boolean;
}

export function computeStreakAndHeatmap(input: {
  responses: StreakResponseInput[];
  submittedExams: StreakExamInput[];
  studyActivities?: StreakStudyInput[];
  scheduledRestWeekday: number | null;
  now?: Date;
}): StreakSummary {
  const now = input.now ?? new Date();
  const todayKey = toBahiaDateKey(now);

  const byDay = new Map<string, DayAgg>();

  const ensureDay = (key: string): DayAgg => {
    const existing = byDay.get(key);
    if (existing) return existing;
    const created: DayAgg = {
      count: 0,
      qualifiedCount: 0,
      studyCount: 0,
      reliableTotal: 0,
      reliableCorrect: 0,
      hasSubmittedExam: false,
    };
    byDay.set(key, created);
    return created;
  };

  for (const r of input.responses) {
    const key = toBahiaDateKey(r.answeredAt);
    const agg = ensureDay(key);
    agg.count += 1;

    const isChute = r.confidenceLevel <= 1;
    const isQualified =
      (r.isFirstSeen && !isChute) || r.attemptMode === 'review';

    if (isQualified) {
      agg.qualifiedCount += 1;
    }

    if (r.isFirstSeen && !(r.isCorrect && isChute)) {
      agg.reliableTotal += 1;
      if (r.isCorrect) agg.reliableCorrect += 1;
    }
  }

  for (const ex of input.submittedExams) {
    const key = toBahiaDateKey(ex.submittedAt);
    const agg = ensureDay(key);
    agg.hasSubmittedExam = true;
  }

  const seenStudyKeys = new Set<string>();
  for (const st of input.studyActivities ?? []) {
    const key = toBahiaDateKey(st.studiedAt);
    const minuteBucket = Math.floor(st.studiedAt.getTime() / 60000);
    const dedupeKey = `${key}|${st.kind}|${minuteBucket}`;
    if (seenStudyKeys.has(dedupeKey)) continue;
    seenStudyKeys.add(dedupeKey);
    const agg = ensureDay(key);
    agg.studyCount += 1;
  }

  const isDayPracticed = (agg: DayAgg | undefined): boolean => {
    if (!agg) return false;
    return (
      agg.qualifiedCount >= STREAK_MIN_QUALIFIED_PER_DAY || agg.hasSubmittedExam
    );
  };

  const isDayStudied = (agg: DayAgg | undefined): boolean => {
    if (!agg) return false;
    return agg.studyCount >= 1;
  };

  const isDayValid = (agg: DayAgg | undefined): boolean =>
    isDayPracticed(agg) || isDayStudied(agg);

  const todayAgg = byDay.get(todayKey);
  const todayStudied = isDayStudied(todayAgg);
  const todayPracticed = isDayPracticed(todayAgg);
  const todayValid = todayStudied || todayPracticed;
  const todayStudyCount = todayAgg?.studyCount ?? 0;
  const todayQualifiedCount = todayAgg?.qualifiedCount ?? 0;
  const todayIsScheduledRest =
    input.scheduledRestWeekday !== null &&
    weekdayFromKey(todayKey) === input.scheduledRestWeekday;

  // Build 90-day heatmap oldest -> newest
  const dailyHeatmap90d: HeatmapDay[] = [];
  for (let offset = -89; offset <= 0; offset += 1) {
    const dateKey = addDaysToKey(todayKey, offset);
    const agg = byDay.get(dateKey);
    const studied = isDayStudied(agg);
    const practiced = isDayPracticed(agg);
    const valid = studied || practiced;
    const isRest =
      !valid &&
      input.scheduledRestWeekday !== null &&
      weekdayFromKey(dateKey) === input.scheduledRestWeekday;

    let status: HeatmapDayStatus = 'empty';
    if (valid) status = 'valid';
    else if (isRest) status = 'rest';
    else if ((agg?.count ?? 0) > 0) status = 'partial';

    let activityKind: HeatmapActivityKind = 'empty';
    if (studied && practiced) activityKind = 'both';
    else if (practiced) activityKind = 'practiced';
    else if (studied) activityKind = 'studied';
    else if (isRest) activityKind = 'rest';
    else if ((agg?.count ?? 0) > 0) activityKind = 'partial';

    dailyHeatmap90d.push({
      date: dateKey,
      count: agg?.count ?? 0,
      qualifiedCount: agg?.qualifiedCount ?? 0,
      studyCount: agg?.studyCount ?? 0,
      studied,
      practiced,
      reliableAccuracy:
        agg && agg.reliableTotal > 0
          ? Number((agg.reliableCorrect / agg.reliableTotal).toFixed(4))
          : null,
      status,
      activityKind,
    });
  }

  // Compute current streak walking backwards from today (or yesterday if today not yet valid)
  let currentStreak = 0;
  const restWeeksUsed = new Set<string>();
  let cursor = todayValid ? todayKey : addDaysToKey(todayKey, -1);

  for (let i = 0; i < 365; i += 1) {
    const agg = byDay.get(cursor);
    if (isDayValid(agg)) {
      currentStreak += 1;
      cursor = addDaysToKey(cursor, -1);
      continue;
    }

    const wk = isoWeekKey(cursor);
    const canRest =
      input.scheduledRestWeekday !== null &&
      weekdayFromKey(cursor) === input.scheduledRestWeekday &&
      !restWeeksUsed.has(wk);

    if (canRest && currentStreak > 0) {
      restWeeksUsed.add(wk);
      cursor = addDaysToKey(cursor, -1);
      continue;
    }

    // Also allow today itself being scheduled rest when checking yesterday's streak
    if (i === 0 && !todayValid && todayIsScheduledRest) {
      cursor = addDaysToKey(cursor, -1);
      continue;
    }

    break;
  }

  // Compute longest streak over available history + 90d window
  let allKeys = Array.from(byDay.keys()).sort();
  let longestStreak = currentStreak;
  if (allKeys.length > 0) {
    const earliest = allKeys[0]!;
    let walk = earliest;
    let running = 0;
    const longestRestWeeks = new Set<string>();

    while (walk <= todayKey) {
      const agg = byDay.get(walk);
      if (isDayValid(agg)) {
        running += 1;
        if (running > longestStreak) longestStreak = running;
      } else {
        const wk = isoWeekKey(walk);
        const canRest =
          running > 0 &&
          input.scheduledRestWeekday !== null &&
          weekdayFromKey(walk) === input.scheduledRestWeekday &&
          !longestRestWeeks.has(wk);
        if (canRest) {
          longestRestWeeks.add(wk);
        } else {
          running = 0;
        }
      }
      walk = addDaysToKey(walk, 1);
    }
  }
  allKeys = [];

  const activeLearningDays30d = dailyHeatmap90d
    .slice(-30)
    .filter((d) => d.status === 'valid').length;
  const totalStudiedDays90d = dailyHeatmap90d.filter((d) => d.studied).length;
  const totalPracticedDays90d = dailyHeatmap90d.filter((d) => d.practiced).length;
  const totalBothDays90d = dailyHeatmap90d.filter(
    (d) => d.studied && d.practiced
  ).length;
  const totalActiveDays90d = dailyHeatmap90d.filter(
    (d) => d.status === 'valid'
  ).length;

  const achievedMilestones = STREAK_MILESTONES.filter(
    (m) => longestStreak >= m
  );
  const nextMilestone =
    STREAK_MILESTONES.find((m) => currentStreak < m) ?? null;

  return {
    currentStreak,
    longestStreak,
    todayValid,
    todayStudied,
    todayPracticed,
    todayStudyCount,
    todayQualifiedCount,
    todayTargetForStreak: STREAK_MIN_QUALIFIED_PER_DAY,
    todayIsScheduledRest,
    nextMilestone,
    achievedMilestones: [...achievedMilestones],
    activeLearningDays30d,
    totalStudiedDays90d,
    totalPracticedDays90d,
    totalBothDays90d,
    totalActiveDays90d,
    dailyHeatmap90d,
  };
}
