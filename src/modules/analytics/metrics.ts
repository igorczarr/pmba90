import type { ErrorCode } from '@/modules/learning-engine/error-classifier';

export interface ResponseMetricRow {
  questionId: string;
  subjectId: string;
  subjectName: string;
  area: 'general' | 'specific';
  isCorrect: boolean;
  isFirstSeen: boolean;
  confidenceLevel: number;
  durationSeconds: number;
  answeredAt: Date;
  errorCodes: ErrorCode[];
}

export interface OverviewMetrics {
  totalResponses: number;
  uniqueQuestions: number;
  unseenCount: number;
  repeatedCount: number;
  unseenCorrectCount: number;
  unseenChutesCount: number;
  unseenReliableTotal: number;
  unseenReliableCorrect: number;
  reliableUnseenAccuracy: number | null;
  rawUnseenAccuracy: number | null;
  repeatedAccuracy: number | null;
  averageDurationSeconds: number | null;
  errorDistribution: Array<{ code: ErrorCode; count: number }>;
  bySubject: Array<{
    subjectId: string;
    subjectName: string;
    area: 'general' | 'specific';
    unseenTotal: number;
    unseenReliableTotal: number;
    unseenReliableCorrect: number;
    reliableAccuracy: number | null;
    chutesCount: number;
  }>;
  weeklySeries: Array<{
    weekLabel: string;
    unseenTotal: number;
    reliableAccuracy: number | null;
  }>;
}

function getIsoWeekLabel(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-S${String(weekNo).padStart(2, '0')}`;
}

export function computeOverviewMetrics(rows: ResponseMetricRow[]): OverviewMetrics {
  const uniqueIds = new Set<string>();
  let unseenCount = 0;
  let repeatedCount = 0;
  let unseenCorrectCount = 0;
  let unseenChutesCount = 0;
  let unseenReliableTotal = 0;
  let unseenReliableCorrect = 0;
  let repeatedCorrectCount = 0;
  let durationSum = 0;

  const errorCounts = new Map<ErrorCode, number>();
  const subjectAgg = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      area: 'general' | 'specific';
      unseenTotal: number;
      unseenReliableTotal: number;
      unseenReliableCorrect: number;
      chutesCount: number;
    }
  >();
  const weeklyAgg = new Map<
    string,
    { unseenTotal: number; reliableTotal: number; reliableCorrect: number }
  >();

  for (const row of rows) {
    uniqueIds.add(row.questionId);
    durationSum += row.durationSeconds;

    for (const code of row.errorCodes) {
      errorCounts.set(code, (errorCounts.get(code) ?? 0) + 1);
    }

    const isChute = row.confidenceLevel <= 1 || row.errorCodes.includes('E9');

    if (row.isFirstSeen) {
      unseenCount += 1;
      if (row.isCorrect) unseenCorrectCount += 1;

      if (row.isCorrect && isChute) {
        unseenChutesCount += 1;
      } else {
        unseenReliableTotal += 1;
        if (row.isCorrect) unseenReliableCorrect += 1;
      }

      const subj = subjectAgg.get(row.subjectId) ?? {
        subjectId: row.subjectId,
        subjectName: row.subjectName,
        area: row.area,
        unseenTotal: 0,
        unseenReliableTotal: 0,
        unseenReliableCorrect: 0,
        chutesCount: 0,
      };
      subj.unseenTotal += 1;
      if (row.isCorrect && isChute) {
        subj.chutesCount += 1;
      } else {
        subj.unseenReliableTotal += 1;
        if (row.isCorrect) subj.unseenReliableCorrect += 1;
      }
      subjectAgg.set(row.subjectId, subj);

      const wk = getIsoWeekLabel(row.answeredAt);
      const wkEntry = weeklyAgg.get(wk) ?? {
        unseenTotal: 0,
        reliableTotal: 0,
        reliableCorrect: 0,
      };
      wkEntry.unseenTotal += 1;
      if (!(row.isCorrect && isChute)) {
        wkEntry.reliableTotal += 1;
        if (row.isCorrect) wkEntry.reliableCorrect += 1;
      }
      weeklyAgg.set(wk, wkEntry);
    } else {
      repeatedCount += 1;
      if (row.isCorrect) repeatedCorrectCount += 1;
    }
  }

  return {
    totalResponses: rows.length,
    uniqueQuestions: uniqueIds.size,
    unseenCount,
    repeatedCount,
    unseenCorrectCount,
    unseenChutesCount,
    unseenReliableTotal,
    unseenReliableCorrect,
    reliableUnseenAccuracy:
      unseenReliableTotal > 0
        ? Number((unseenReliableCorrect / unseenReliableTotal).toFixed(4))
        : null,
    rawUnseenAccuracy:
      unseenCount > 0
        ? Number((unseenCorrectCount / unseenCount).toFixed(4))
        : null,
    repeatedAccuracy:
      repeatedCount > 0
        ? Number((repeatedCorrectCount / repeatedCount).toFixed(4))
        : null,
    averageDurationSeconds:
      rows.length > 0 ? Math.round(durationSum / rows.length) : null,
    errorDistribution: Array.from(errorCounts.entries())
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
    bySubject: Array.from(subjectAgg.values()).map((s) => ({
      ...s,
      reliableAccuracy:
        s.unseenReliableTotal > 0
          ? Number((s.unseenReliableCorrect / s.unseenReliableTotal).toFixed(4))
          : null,
    })),
    weeklySeries: Array.from(weeklyAgg.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([weekLabel, w]) => ({
        weekLabel,
        unseenTotal: w.unseenTotal,
        reliableAccuracy:
          w.reliableTotal > 0
            ? Number((w.reliableCorrect / w.reliableTotal).toFixed(4))
            : null,
      })),
  };
}
