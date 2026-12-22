import { and, asc, eq, sql } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  competitionRegions,
  competitionVersions,
  regionalCutoffs,
} from '@/db/schema';
import {
  type CandidateGender,
  type CompetitionModality,
  type RegionalCohortSnapshot,
  type RegionalCutoffRecord,
  type HybridCutoffResult,
  computeHybridCutoff,
} from './regional-readiness';

export interface RegionOptionDTO {
  code: string;
  name: string;
  headquartersCity: string;
  cprLabel: string;
  displayOrder: number;
  cutoffs: RegionalCutoffRecord[];
}

export interface RegionalCutoffContext {
  isConfigured: boolean;
  cutoff: RegionalCutoffRecord;
  cohort: RegionalCohortSnapshot;
  hybridCutoff: HybridCutoffResult;
  availableRegions: RegionOptionDTO[];
}

export interface ExamRegionalBenchmark {
  isConfigured: boolean;
  regionCode: string;
  regionName: string;
  gender: CandidateGender;
  modality: CompetitionModality;
  calibratedObjectiveCutoff: number;
  tacticalTargetScore: number;
  cohortMode: 'historical_only' | 'hybrid_calibrated';
  cohortSampleSize: number;
}

const DEFAULT_FALLBACK_CUTOFF: RegionalCutoffRecord = {
  regionCode: 'REG-01',
  regionName: 'Salvador e RMS',
  headquartersCity: 'Salvador',
  cprLabel: 'CPR-Atlântico / BTS / Central / RMS',
  gender: 'masculino',
  modality: 'ampla',
  objectiveCutoffScore: 68.75,
  tacticalTargetScore: 73.75,
  finalCombinedCutoff: 151.25,
  vacancies: 708,
  competitionRatio: 23.5,
  dataConfidence: 'derived_from_homologated',
  sourceLabel:
    'FCC 2023 (Edital SAEB 05/2022) · Nota final homologada e referência objetiva da cláusula de barreira',
};

export async function listRegionalCutoffs(
  db: Database,
  versionCode = 'SAEB-02-2022'
): Promise<RegionOptionDTO[]> {
  let [version] = await db
    .select({ id: competitionVersions.id })
    .from(competitionVersions)
    .where(eq(competitionVersions.code, versionCode))
    .limit(1);

  if (!version) {
    [version] = await db
      .select({ id: competitionVersions.id })
      .from(competitionVersions)
      .limit(1);
  }
  if (!version) return [];

  const rows = await db
    .select({
      regionCode: competitionRegions.code,
      regionName: competitionRegions.name,
      headquartersCity: competitionRegions.headquartersCity,
      cprLabel: competitionRegions.cprLabel,
      displayOrder: competitionRegions.displayOrder,
      gender: regionalCutoffs.gender,
      modality: regionalCutoffs.modality,
      objectiveCutoffScore: regionalCutoffs.objectiveCutoffScore,
      tacticalTargetScore: regionalCutoffs.tacticalTargetScore,
      finalCombinedCutoff: regionalCutoffs.finalCombinedCutoff,
      vacancies: regionalCutoffs.vacancies,
      competitionRatio: regionalCutoffs.competitionRatio,
      dataConfidence: regionalCutoffs.dataConfidence,
      sourceLabel: regionalCutoffs.sourceLabel,
    })
    .from(competitionRegions)
    .innerJoin(regionalCutoffs, eq(regionalCutoffs.regionId, competitionRegions.id))
    .where(
      and(
        eq(competitionRegions.competitionVersionId, version.id),
        eq(competitionRegions.isActive, true)
      )
    )
    .orderBy(asc(competitionRegions.displayOrder));

  const map = new Map<string, RegionOptionDTO>();
  for (const r of rows) {
    let entry = map.get(r.regionCode);
    if (!entry) {
      entry = {
        code: r.regionCode,
        name: r.regionName,
        headquartersCity: r.headquartersCity,
        cprLabel: r.cprLabel,
        displayOrder: r.displayOrder,
        cutoffs: [],
      };
      map.set(r.regionCode, entry);
    }
    entry.cutoffs.push({
      regionCode: r.regionCode,
      regionName: r.regionName,
      headquartersCity: r.headquartersCity,
      cprLabel: r.cprLabel,
      gender: r.gender,
      modality: r.modality,
      objectiveCutoffScore: Number(r.objectiveCutoffScore),
      tacticalTargetScore: Number(r.tacticalTargetScore),
      finalCombinedCutoff:
        r.finalCombinedCutoff !== null ? Number(r.finalCombinedCutoff) : null,
      vacancies: r.vacancies,
      competitionRatio:
        r.competitionRatio !== null ? Number(r.competitionRatio) : null,
      dataConfidence: r.dataConfidence,
      sourceLabel: r.sourceLabel,
    });
  }

  return Array.from(map.values()).sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function getRegionalCohortSnapshot(
  db: Database,
  params: {
    regionCode: string;
    gender: CandidateGender;
    modality: CompetitionModality;
  }
): Promise<RegionalCohortSnapshot> {
  const result = await db.execute<{
    active_count: number;
    p50: number | null;
    p75: number | null;
    p90: number | null;
  }>(sql`
    WITH user_best AS (
      SELECT
        a.user_id,
        MAX(
          ((a.result_snapshot->>'simulatedScore')::numeric
          / (a.result_snapshot->>'maxPossibleScore')::numeric) * 100
        ) AS best_score
      FROM attempts a
      INNER JOIN user_study_profiles p ON p.user_id = a.user_id
      WHERE a.mode = 'exam'
        AND a.status = 'submitted'
        AND a.submitted_at >= NOW() - INTERVAL '90 days'
        AND a.result_snapshot IS NOT NULL
        AND COALESCE((a.result_snapshot->>'totalQuestions')::int, 0) >= 60
        AND COALESCE((a.result_snapshot->>'maxPossibleScore')::numeric, 0) > 0
        AND p.target_region_code = ${params.regionCode}
        AND p.target_gender = ${params.gender}
        AND p.target_modality = ${params.modality}
      GROUP BY a.user_id
    )
    SELECT
      COUNT(*)::int AS active_count,
      percentile_cont(0.50) WITHIN GROUP (ORDER BY best_score)::float8 AS p50,
      percentile_cont(0.75) WITHIN GROUP (ORDER BY best_score)::float8 AS p75,
      percentile_cont(0.90) WITHIN GROUP (ORDER BY best_score)::float8 AS p90
    FROM user_best
  `);

  const row = result.rows[0];
  if (!row || Number(row.active_count) === 0) {
    return {
      activeCandidatesCount: 0,
      p50Score: null,
      p75Score: null,
      p90Score: null,
    };
  }

  return {
    activeCandidatesCount: Number(row.active_count),
    p50Score: row.p50 !== null && Number.isFinite(Number(row.p50)) ? Number(row.p50) : null,
    p75Score: row.p75 !== null && Number.isFinite(Number(row.p75)) ? Number(row.p75) : null,
    p90Score: row.p90 !== null && Number.isFinite(Number(row.p90)) ? Number(row.p90) : null,
  };
}

export async function resolveRegionalCutoffContext(
  db: Database,
  profile: {
    targetRegionCode: string | null;
    targetGender: CandidateGender | null;
    targetModality: CompetitionModality | null;
  }
): Promise<RegionalCutoffContext> {
  const availableRegions = await listRegionalCutoffs(db);
  const isConfigured = Boolean(
    profile.targetRegionCode && profile.targetGender && profile.targetModality
  );

  const lookupCode = profile.targetRegionCode ?? 'REG-01';
  const lookupGender: CandidateGender = profile.targetGender ?? 'masculino';
  const lookupModality: CompetitionModality = profile.targetModality ?? 'ampla';

  const matchedRegion =
    availableRegions.find((r) => r.code === lookupCode) ?? availableRegions[0];
  const matchedCutoff =
    matchedRegion?.cutoffs.find(
      (c) => c.gender === lookupGender && c.modality === lookupModality
    ) ??
    matchedRegion?.cutoffs[0] ??
    DEFAULT_FALLBACK_CUTOFF;

  const cohort = await getRegionalCohortSnapshot(db, {
    regionCode: matchedCutoff.regionCode,
    gender: matchedCutoff.gender,
    modality: matchedCutoff.modality,
  });

  const hybridCutoff = computeHybridCutoff(matchedCutoff, cohort);

  return {
    isConfigured,
    cutoff: matchedCutoff,
    cohort,
    hybridCutoff,
    availableRegions,
  };
}

export function toExamRegionalBenchmark(
  ctx: RegionalCutoffContext
): ExamRegionalBenchmark {
  return {
    isConfigured: ctx.isConfigured,
    regionCode: ctx.cutoff.regionCode,
    regionName: ctx.cutoff.regionName,
    gender: ctx.cutoff.gender,
    modality: ctx.cutoff.modality,
    calibratedObjectiveCutoff: ctx.hybridCutoff.calibratedObjectiveCutoff,
    tacticalTargetScore: ctx.hybridCutoff.tacticalTargetScore,
    cohortMode: ctx.hybridCutoff.mode,
    cohortSampleSize: ctx.hybridCutoff.cohortSampleSize,
  };
}
