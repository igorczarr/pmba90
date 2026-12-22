import { describe, expect, it } from 'vitest';
import {
  computeHybridCutoff,
  evaluateRegionalReadiness,
  type RegionalCutoffRecord,
  type SubjectReadinessInput,
} from './regional-readiness';

const BASE_CUTOFF: RegionalCutoffRecord = {
  regionCode: 'REG-01',
  regionName: 'Salvador e RMS',
  headquartersCity: 'Salvador',
  cprLabel: 'CPR-Atlântico',
  gender: 'masculino',
  modality: 'ampla',
  objectiveCutoffScore: 68.75,
  tacticalTargetScore: 73.75,
  finalCombinedCutoff: 151.25,
  vacancies: 708,
  competitionRatio: 23.5,
  dataConfidence: 'derived_from_homologated',
  sourceLabel: 'FCC 2023',
};

function makeSubjects(accPct: number, perSubjectTotal = 15): SubjectReadinessInput[] {
  const names = [
    'Língua Portuguesa',
    'Raciocínio Lógico',
    'História do Brasil',
    'Geografia do Brasil',
    'Atualidades',
    'Direito Constitucional',
  ];
  return names.map((name, i) => ({
    subjectId: `sub-${i}`,
    subjectName: name,
    area: i < 5 ? 'general' : 'specific',
    expectedQuestionsInExam: i === 0 ? 15 : 8,
    reliableUnseenTotal: perSubjectTotal,
    reliableUnseenCorrect: Math.round(perSubjectTotal * accPct),
    chutesCount: 0,
    dominantErrorCode: i === 0 ? 'E2' : null,
    prioritySkills: [{ skillCode: `SK-${i}`, skillName: `Habilidade ${i}` }],
    studyUnitSlug: i === 0 ? 'port-sintaxe' : null,
  }));
}

describe('regional-readiness', () => {
  it('mantém 100% histórico quando coorte tem menos de 15 candidatos (N=0 e N=14)', () => {
    const r0 = computeHybridCutoff(BASE_CUTOFF, {
      activeCandidatesCount: 0,
      p50Score: null,
      p75Score: null,
      p90Score: null,
    });
    expect(r0.mode).toBe('historical_only');
    expect(r0.platformWeightPct).toBe(0);
    expect(r0.calibratedObjectiveCutoff).toBe(68.75);

    const r14 = computeHybridCutoff(BASE_CUTOFF, {
      activeCandidatesCount: 14,
      p50Score: 70,
      p75Score: 80,
      p90Score: 85,
    });
    expect(r14.mode).toBe('historical_only');
    expect(r14.platformWeightPct).toBe(0);
    expect(r14.calibratedObjectiveCutoff).toBe(68.75);
  });

  it('ativa calibração híbrida progressiva em N>=15 com teto de 30%', () => {
    const r15 = computeHybridCutoff(BASE_CUTOFF, {
      activeCandidatesCount: 15,
      p50Score: 72,
      p75Score: 78.75,
      p90Score: 84,
    });
    expect(r15.mode).toBe('hybrid_calibrated');
    expect(r15.platformWeightPct).toBe(10);
    expect(r15.calibratedObjectiveCutoff).toBeCloseTo(69.75, 2);

    const r200 = computeHybridCutoff(BASE_CUTOFF, {
      activeCandidatesCount: 200,
      p50Score: 74,
      p75Score: 78.75,
      p90Score: 88,
    });
    expect(r200.mode).toBe('hybrid_calibrated');
    expect(r200.platformWeightPct).toBe(30);
    expect(r200.calibratedObjectiveCutoff).toBeCloseTo(
      68.75 * 0.7 + 78.75 * 0.3,
      2
    );
  });

  it('classifica dados_insuficientes quando há menos de 60 inéditas confiáveis', () => {
    const report = evaluateRegionalReadiness({
      isConfigured: true,
      cutoff: BASE_CUTOFF,
      cohort: { activeCandidatesCount: 0, p50Score: null, p75Score: null, p90Score: null },
      subjectStats: makeSubjects(0.85, 5),
      recentFullExamScores: [],
      totalSkills: 40,
      diagnosedSkills: 10,
      overallRetentionRate: null,
    });
    expect(report.verdictCode).toBe('dados_insuficientes');
  });

  it('classifica abaixo_minimo e abaixo_corte corretamente', () => {
    const elim = evaluateRegionalReadiness({
      isConfigured: true,
      cutoff: BASE_CUTOFF,
      cohort: { activeCandidatesCount: 0, p50Score: null, p75Score: null, p90Score: null },
      subjectStats: makeSubjects(0.47, 15),
      recentFullExamScores: [52],
      totalSkills: 40,
      diagnosedSkills: 20,
      overallRetentionRate: 0.65,
    });
    expect(elim.verdictCode).toBe('abaixo_minimo');

    const below = evaluateRegionalReadiness({
      isConfigured: true,
      cutoff: BASE_CUTOFF,
      cohort: { activeCandidatesCount: 0, p50Score: null, p75Score: null, p90Score: null },
      subjectStats: makeSubjects(0.66, 15),
      recentFullExamScores: [64],
      totalSkills: 40,
      diagnosedSkills: 20,
      overallRetentionRate: 0.72,
    });
    expect(below.verdictCode).toBe('abaixo_corte');
  });

  it('mantém na_zona_de_corte quando nota é alta mas faltam 2 simulados completos acima do corte', () => {
    const report = evaluateRegionalReadiness({
      isConfigured: true,
      cutoff: BASE_CUTOFF,
      cohort: { activeCandidatesCount: 0, p50Score: null, p75Score: null, p90Score: null },
      subjectStats: makeSubjects(0.87, 15),
      recentFullExamScores: [],
      totalSkills: 40,
      diagnosedSkills: 32,
      overallRetentionRate: 0.82,
    });
    expect(report.verdictCode).toBe('na_zona_de_corte');
    expect(report.needsFullExamValidation).toBe(true);
  });

  it('concede pronto_competitivo apenas com todos os gates verdes e ordena pontos recuperáveis', () => {
    const subjects = makeSubjects(0.86, 15);
    subjects[0]!.reliableUnseenCorrect = 9; // Português mais fraca e maior peso -> 1º do plano
    subjects[0]!.reliableUnseenTotal = 15;

    const report = evaluateRegionalReadiness({
      isConfigured: true,
      cutoff: BASE_CUTOFF,
      cohort: { activeCandidatesCount: 0, p50Score: null, p75Score: null, p90Score: null },
      subjectStats: makeSubjects(0.87, 15),
      recentFullExamScores: [78, 82],
      totalSkills: 40,
      diagnosedSkills: 32,
      overallRetentionRate: 0.85,
    });
    expect(report.verdictCode).toBe('pronto_competitivo');

    const gapReport = evaluateRegionalReadiness({
      isConfigured: true,
      cutoff: BASE_CUTOFF,
      cohort: { activeCandidatesCount: 0, p50Score: null, p75Score: null, p90Score: null },
      subjectStats: subjects,
      recentFullExamScores: [76, 77],
      totalSkills: 40,
      diagnosedSkills: 32,
      overallRetentionRate: 0.85,
    });
    expect(gapReport.improvementPlan[0]?.subjectName).toBe('Língua Portuguesa');
    expect(gapReport.improvementPlan[0]?.recommendedAction.href).toBe('/estudar/port-sintaxe');
  });
});
