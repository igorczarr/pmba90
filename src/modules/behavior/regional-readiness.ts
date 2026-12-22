import type { ErrorCode } from '@/modules/learning-engine/error-classifier';

export type CandidateGender = 'masculino' | 'feminino';
export type CompetitionModality = 'ampla' | 'negros';

export const MIN_COHORT_FOR_CALIBRATION = 15;
export const MAX_PLATFORM_WEIGHT = 0.3;
export const MIN_EDITAL_SCORE = 60;

export interface RegionalCutoffRecord {
  regionCode: string;
  regionName: string;
  headquartersCity: string;
  cprLabel: string;
  gender: CandidateGender;
  modality: CompetitionModality;
  objectiveCutoffScore: number;
  tacticalTargetScore: number;
  finalCombinedCutoff: number | null;
  vacancies: number | null;
  competitionRatio: number | null;
  dataConfidence: 'official_homologated' | 'derived_from_homologated';
  sourceLabel: string;
}

export interface RegionalCohortSnapshot {
  activeCandidatesCount: number;
  p50Score: number | null;
  p75Score: number | null;
  p90Score: number | null;
}

export interface HybridCutoffResult {
  mode: 'historical_only' | 'hybrid_calibrated';
  historicalObjectiveCutoff: number;
  historicalTacticalTarget: number;
  cohortSampleSize: number;
  minRequiredForCalibration: number;
  cohortP50Score: number | null;
  cohortP75Score: number | null;
  cohortP90Score: number | null;
  platformWeightPct: number;
  calibratedObjectiveCutoff: number;
  tacticalTargetScore: number;
}

export interface SubjectReadinessInput {
  subjectId: string;
  subjectName: string;
  area: 'general' | 'specific';
  expectedQuestionsInExam: number;
  reliableUnseenTotal: number;
  reliableUnseenCorrect: number;
  chutesCount: number;
  dominantErrorCode: ErrorCode | null;
  prioritySkills: Array<{ skillCode: string; skillName: string }>;
  studyUnitSlug: string | null;
}

export type ReadinessVerdictCode =
  | 'dados_insuficientes'
  | 'abaixo_minimo'
  | 'abaixo_corte'
  | 'na_zona_de_corte'
  | 'pronto_competitivo';

export interface ReadinessGateItem {
  key: string;
  label: string;
  status: 'ok' | 'pending' | 'blocker';
  currentLabel: string;
  targetLabel: string;
  detail: string;
}

export interface SubjectImprovementItem {
  subjectId: string;
  subjectName: string;
  expectedQuestionsInExam: number;
  reliableUnseenTotal: number;
  currentAccuracyPct: number | null;
  targetAccuracyPct: number;
  recoverablePoints: number;
  dominantErrorCode: ErrorCode | null;
  prioritySkills: Array<{ skillCode: string; skillName: string }>;
  recommendedAction: {
    kind: 'study_unit' | 'practice_subject';
    href: string;
    label: string;
  };
}

export interface RegionalReadinessReport {
  isConfigured: boolean;
  cutoff: RegionalCutoffRecord;
  hybridCutoff: HybridCutoffResult;
  verdictCode: ReadinessVerdictCode;
  verdictLabel: string;
  verdictSummary: string;
  projectedObjectiveScore: number | null;
  weightedUnseenScore: number | null;
  recentExamsAvgScore: number | null;
  needsFullExamValidation: boolean;
  gapToCutoff: number | null;
  gapToTacticalTarget: number | null;
  reliableUnseenTotal: number;
  diagnosedSubjectsCount: number;
  fullExamsCount: number;
  fullExamsAboveCutoff: number;
  chuteRatePct: number | null;
  readinessGates: ReadinessGateItem[];
  improvementPlan: SubjectImprovementItem[];
  disclaimer: string;
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

export function computeHybridCutoff(
  historical: Pick<RegionalCutoffRecord, 'objectiveCutoffScore' | 'tacticalTargetScore'>,
  cohort: RegionalCohortSnapshot
): HybridCutoffResult {
  const canCalibrate =
    cohort.activeCandidatesCount >= MIN_COHORT_FOR_CALIBRATION &&
    cohort.p75Score !== null &&
    Number.isFinite(cohort.p75Score);

  if (!canCalibrate) {
    return {
      mode: 'historical_only',
      historicalObjectiveCutoff: round2(historical.objectiveCutoffScore),
      historicalTacticalTarget: round2(historical.tacticalTargetScore),
      cohortSampleSize: cohort.activeCandidatesCount,
      minRequiredForCalibration: MIN_COHORT_FOR_CALIBRATION,
      cohortP50Score: cohort.p50Score !== null ? round2(cohort.p50Score) : null,
      cohortP75Score: cohort.p75Score !== null ? round2(cohort.p75Score) : null,
      cohortP90Score: cohort.p90Score !== null ? round2(cohort.p90Score) : null,
      platformWeightPct: 0,
      calibratedObjectiveCutoff: round2(historical.objectiveCutoffScore),
      tacticalTargetScore: round2(historical.tacticalTargetScore),
    };
  }

  const normalizedProgress = Math.max(
    0,
    Math.min(1, (cohort.activeCandidatesCount - MIN_COHORT_FOR_CALIBRATION) / 85)
  );
  const weight = Math.min(MAX_PLATFORM_WEIGHT, 0.1 + normalizedProgress * 0.2);
  const calibrated = round2(
    historical.objectiveCutoffScore * (1 - weight) + cohort.p75Score! * weight
  );
  const tactical = round2(Math.min(92.5, calibrated + 5));

  return {
    mode: 'hybrid_calibrated',
    historicalObjectiveCutoff: round2(historical.objectiveCutoffScore),
    historicalTacticalTarget: round2(historical.tacticalTargetScore),
    cohortSampleSize: cohort.activeCandidatesCount,
    minRequiredForCalibration: MIN_COHORT_FOR_CALIBRATION,
    cohortP50Score: cohort.p50Score !== null ? round2(cohort.p50Score) : null,
    cohortP75Score: round2(cohort.p75Score!),
    cohortP90Score: cohort.p90Score !== null ? round2(cohort.p90Score) : null,
    platformWeightPct: Math.round(weight * 100),
    calibratedObjectiveCutoff: calibrated,
    tacticalTargetScore: tactical,
  };
}

export function computeProjectedObjectiveScore(input: {
  subjectStats: SubjectReadinessInput[];
  recentFullExamScores: number[];
}): {
  projectedObjectiveScore: number | null;
  weightedUnseenScore: number | null;
  recentExamsAvgScore: number | null;
  needsFullExamValidation: boolean;
} {
  let weightSum = 0;
  let weightedAccSum = 0;
  for (const s of input.subjectStats) {
    if (s.reliableUnseenTotal <= 0) continue;
    const acc = s.reliableUnseenCorrect / s.reliableUnseenTotal;
    const w = Math.max(1, s.expectedQuestionsInExam);
    weightSum += w;
    weightedAccSum += acc * w;
  }

  const weightedUnseenScore =
    weightSum > 0 ? round2((weightedAccSum / weightSum) * 100) : null;
  const recentSlice = input.recentFullExamScores.slice(0, 3);
  const recentExamsAvgScore =
    recentSlice.length > 0
      ? round2(recentSlice.reduce((a, b) => a + b, 0) / recentSlice.length)
      : null;

  if (weightedUnseenScore === null && recentExamsAvgScore === null) {
    return {
      projectedObjectiveScore: null,
      weightedUnseenScore: null,
      recentExamsAvgScore: null,
      needsFullExamValidation: true,
    };
  }

  if (weightedUnseenScore !== null && recentExamsAvgScore !== null) {
    return {
      projectedObjectiveScore: round2(
        weightedUnseenScore * 0.6 + recentExamsAvgScore * 0.4
      ),
      weightedUnseenScore,
      recentExamsAvgScore,
      needsFullExamValidation: false,
    };
  }

  return {
    projectedObjectiveScore: weightedUnseenScore ?? recentExamsAvgScore,
    weightedUnseenScore,
    recentExamsAvgScore,
    needsFullExamValidation: recentExamsAvgScore === null,
  };
}

const VERDICT_META: Record<ReadinessVerdictCode, { label: string; summary: string }> = {
  dados_insuficientes: {
    label: 'Diagnóstico em construção',
    summary:
      'Responda mais questões inéditas confiáveis em diferentes disciplinas para destravar seu veredito regional.',
  },
  abaixo_minimo: {
    label: 'Risco eliminatório',
    summary:
      'Sua projeção ainda está abaixo do mínimo de 60 pts do edital. Priorize os assuntos de maior peso antes de acelerar simulados.',
  },
  abaixo_corte: {
    label: 'Abaixo do corte regional',
    summary:
      'Você já supera o piso eliminatório, mas ainda precisa ganhar margem nas disciplinas com mais pontos na mesa.',
  },
  na_zona_de_corte: {
    label: 'Na zona de corte',
    summary:
      'Desempenho competitivo, mas faltam margem de segurança ou validações completas (simulados, cobertura ou retenção).',
  },
  pronto_competitivo: {
    label: 'Pronto para brigar pela vaga',
    summary:
      'Projeção acima da meta tática regional, consistência em simulados completos e equilíbrio entre as disciplinas.',
  },
};

export function evaluateRegionalReadiness(input: {
  isConfigured: boolean;
  cutoff: RegionalCutoffRecord;
  cohort: RegionalCohortSnapshot;
  subjectStats: SubjectReadinessInput[];
  recentFullExamScores: number[];
  totalSkills: number;
  diagnosedSkills: number;
  overallRetentionRate: number | null;
}): RegionalReadinessReport {
  const hybridCutoff = computeHybridCutoff(input.cutoff, input.cohort);
  const projection = computeProjectedObjectiveScore({
    subjectStats: input.subjectStats,
    recentFullExamScores: input.recentFullExamScores,
  });

  const reliableUnseenTotal = input.subjectStats.reduce(
    (sum, s) => sum + s.reliableUnseenTotal,
    0
  );
  const totalChutes = input.subjectStats.reduce((sum, s) => sum + s.chutesCount, 0);
  const totalAttemptsBase = reliableUnseenTotal + totalChutes;
  const chuteRatePct =
    totalAttemptsBase > 0 ? Math.round((totalChutes / totalAttemptsBase) * 100) : null;

  const diagnosedSubjectsCount = input.subjectStats.filter(
    (s) => s.reliableUnseenTotal > 0
  ).length;
  const coveragePct =
    input.totalSkills > 0 ? input.diagnosedSkills / input.totalSkills : 0;

  const fullExamsAboveCutoff = input.recentFullExamScores.filter(
    (score) => score >= hybridCutoff.calibratedObjectiveCutoff
  ).length;

  const collapsedSubjects = input.subjectStats.filter(
    (s) =>
      s.reliableUnseenTotal >= 8 &&
      s.reliableUnseenCorrect / s.reliableUnseenTotal < 0.5
  );

  const projected = projection.projectedObjectiveScore;
  const gapToCutoff =
    projected !== null
      ? round2(projected - hybridCutoff.calibratedObjectiveCutoff)
      : null;
  const gapToTacticalTarget =
    projected !== null ? round2(projected - hybridCutoff.tacticalTargetScore) : null;

  const retentionOk =
    input.overallRetentionRate === null || input.overallRetentionRate >= 0.7;
  const chuteOk = chuteRatePct === null || chuteRatePct <= 10;

  let verdictCode: ReadinessVerdictCode;
  if (reliableUnseenTotal < 60 || diagnosedSubjectsCount < 5 || projected === null) {
    verdictCode = 'dados_insuficientes';
  } else if (projected < MIN_EDITAL_SCORE) {
    verdictCode = 'abaixo_minimo';
  } else if (projected < hybridCutoff.calibratedObjectiveCutoff) {
    verdictCode = 'abaixo_corte';
  } else if (
    projected >= hybridCutoff.tacticalTargetScore &&
    fullExamsAboveCutoff >= 2 &&
    coveragePct >= 0.7 &&
    retentionOk &&
    collapsedSubjects.length === 0
  ) {
    verdictCode = 'pronto_competitivo';
  } else {
    verdictCode = 'na_zona_de_corte';
  }

  const targetSubjectPct = Math.min(
    0.92,
    Math.max(0.75, hybridCutoff.tacticalTargetScore / 100)
  );

  const improvementPlan: SubjectImprovementItem[] = input.subjectStats
    .map((s) => {
      const currentAcc =
        s.reliableUnseenTotal > 0
          ? s.reliableUnseenCorrect / s.reliableUnseenTotal
          : 0;
      const maxPts = s.expectedQuestionsInExam * 1.25;
      const recoverablePoints = round2(
        Math.max(0, (targetSubjectPct - currentAcc) * maxPts)
      );
      return {
        subjectId: s.subjectId,
        subjectName: s.subjectName,
        expectedQuestionsInExam: s.expectedQuestionsInExam,
        reliableUnseenTotal: s.reliableUnseenTotal,
        currentAccuracyPct:
          s.reliableUnseenTotal > 0 ? Math.round(currentAcc * 100) : null,
        targetAccuracyPct: Math.round(targetSubjectPct * 100),
        recoverablePoints,
        dominantErrorCode: s.dominantErrorCode,
        prioritySkills: s.prioritySkills.slice(0, 2),
        recommendedAction: s.studyUnitSlug
          ? {
              kind: 'study_unit' as const,
              href: `/estudar/${s.studyUnitSlug}`,
              label: 'Estudar unidade',
            }
          : {
              kind: 'practice_subject' as const,
              href: `/pratica?subjectId=${encodeURIComponent(s.subjectId)}`,
              label: 'Praticar inéditas',
            },
      };
    })
    .filter((item) => item.recoverablePoints > 0)
    .sort((a, b) => b.recoverablePoints - a.recoverablePoints)
    .slice(0, 5);

  const readinessGates: ReadinessGateItem[] = [
    {
      key: 'score',
      label: 'Nota projetada vs meta tática',
      status:
        projected === null
          ? 'pending'
          : projected >= hybridCutoff.tacticalTargetScore
            ? 'ok'
            : projected < MIN_EDITAL_SCORE
              ? 'blocker'
              : 'pending',
      currentLabel: projected !== null ? `${projected.toFixed(1)} pts` : '—',
      targetLabel: `≥ ${hybridCutoff.tacticalTargetScore.toFixed(1)} pts`,
      detail: `Corte estimado do polo: ${hybridCutoff.calibratedObjectiveCutoff.toFixed(1)} pts`,
    },
    {
      key: 'exams',
      label: 'Simulados completos acima do corte',
      status: fullExamsAboveCutoff >= 2 ? 'ok' : 'pending',
      currentLabel: `${fullExamsAboveCutoff}/2`,
      targetLabel: '2+ simulados',
      detail: 'Exige cadernos completos (≥ 60 questões) em modo prova real.',
    },
    {
      key: 'coverage',
      label: 'Cobertura do edital diagnosticada',
      status: coveragePct >= 0.7 ? 'ok' : 'pending',
      currentLabel: `${Math.round(coveragePct * 100)}%`,
      targetLabel: '≥ 70%',
      detail: `${input.diagnosedSkills} de ${input.totalSkills} habilidades medidas em inéditas.`,
    },
    {
      key: 'retention',
      label: 'Retenção FSRS & controle de chutes',
      status: retentionOk && chuteOk ? 'ok' : chuteRatePct !== null && chuteRatePct > 20 ? 'blocker' : 'pending',
      currentLabel:
        input.overallRetentionRate !== null
          ? `${Math.round(input.overallRetentionRate * 100)}% ret. · ${chuteRatePct ?? 0}% E9`
          : `${chuteRatePct ?? 0}% chutes E9`,
      targetLabel: '≥ 70% ret. · ≤ 10% E9',
      detail: 'Acertos por chute (E9) nunca inflam sua nota projetada.',
    },
    {
      key: 'balance',
      label: 'Sem colapso em disciplinas',
      status:
        diagnosedSubjectsCount < 5
          ? 'pending'
          : collapsedSubjects.length === 0
            ? 'ok'
            : 'blocker',
      currentLabel:
        collapsedSubjects.length === 0
          ? 'Equilibrado'
          : `${collapsedSubjects.length} abaixo de 50%`,
      targetLabel: 'Todas ≥ 50%',
      detail:
        collapsedSubjects.length > 0
          ? `Atenção imediata: ${collapsedSubjects.map((s) => s.subjectName).join(', ')}.`
          : 'Nenhuma disciplina avaliada está abaixo de 50%.',
    },
  ];

  const meta = VERDICT_META[verdictCode];

  return {
    isConfigured: input.isConfigured,
    cutoff: input.cutoff,
    hybridCutoff,
    verdictCode,
    verdictLabel: meta.label,
    verdictSummary: meta.summary,
    projectedObjectiveScore: projected,
    weightedUnseenScore: projection.weightedUnseenScore,
    recentExamsAvgScore: projection.recentExamsAvgScore,
    needsFullExamValidation: projection.needsFullExamValidation,
    gapToCutoff,
    gapToTacticalTarget,
    reliableUnseenTotal,
    diagnosedSubjectsCount,
    fullExamsCount: input.recentFullExamScores.length,
    fullExamsAboveCutoff,
    chuteRatePct,
    readinessGates,
    improvementPlan,
    disclaimer:
      'Diagnóstico calculado sobre seu histórico real em inéditas e simulados frente ao corte regional — não constitui garantia ou probabilidade estatística de aprovação.',
  };
}
