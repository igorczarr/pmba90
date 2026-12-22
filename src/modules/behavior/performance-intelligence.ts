import {
  ERROR_TAXONOMY,
  type ErrorCode,
} from '@/modules/learning-engine/error-classifier';
import type { SkillMasteryEvaluation } from '@/modules/learning-engine/mastery-evaluator';

export type CompetencyState =
  | 'nao_diagnosticada'
  | 'critica'
  | 'em_desenvolvimento'
  | 'consolidada'
  | 'dominada';

export interface CompetencyHeatmapInput {
  skillId: string;
  skillCode: string;
  skillName: string;
  subjectId: string;
  subjectName: string;
  area: 'general' | 'specific';
  expectedQuestionsInExam: number;
  unseenTotal: number;
  mastery: SkillMasteryEvaluation;
  fsrsReps: number;
  fsrsStability: number;
  lastAnsweredAt: Date | null;
}

export interface CompetencyHeatmapItem {
  skillId: string;
  skillCode: string;
  skillName: string;
  subjectId: string;
  subjectName: string;
  area: 'general' | 'specific';
  state: CompetencyState;
  reliableAccuracy: number | null;
  sampleCurrent: number;
  sampleTarget: number;
  fsrsStability: number;
  lastAnsweredAt: string | null;
}

export function classifyCompetencyState(
  input: Pick<
    CompetencyHeatmapInput,
    'unseenTotal' | 'mastery' | 'fsrsReps' | 'fsrsStability'
  >
): CompetencyState {
  if (input.unseenTotal === 0) return 'nao_diagnosticada';
  if (input.mastery.status === 'consolidada') {
    if (input.fsrsReps >= 2 && input.fsrsStability >= 7) {
      return 'dominada';
    }
    return 'consolidada';
  }
  if (
    input.mastery.status === 'prioridade_alta' ||
    (input.mastery.sampleProgress.current >= 5 &&
      (input.mastery.reliableAccuracy ?? 1) < 0.55)
  ) {
    return 'critica';
  }
  return 'em_desenvolvimento';
}

export interface RetentionWindowRow {
  window: 'D+1' | 'D+7' | 'D+30';
  label: string;
  total: number;
  retained: number;
  rate: number | null;
}

export interface ReviewRetentionEventInput {
  reviewedAt: Date;
  previousAnsweredAt: Date | null;
  fsrsRating: number; // 1=Again, 2=Hard, 3=Good, 4=Easy
}

export function computeRetentionWindows(
  events: ReviewRetentionEventInput[]
): RetentionWindowRow[] {
  const buckets = {
    'D+1': { total: 0, retained: 0, label: 'Curto prazo (1–3d)' },
    'D+7': { total: 0, retained: 0, label: 'Médio prazo (4–14d)' },
    'D+30': { total: 0, retained: 0, label: 'Longo prazo (15+d)' },
  };

  for (const ev of events) {
    if (!ev.previousAnsweredAt) continue;
    const diffDays =
      (ev.reviewedAt.getTime() - ev.previousAnsweredAt.getTime()) / 86400000;
    if (diffDays < 0.5) continue;

    const bucket =
      diffDays <= 3
        ? buckets['D+1']
        : diffDays <= 14
          ? buckets['D+7']
          : buckets['D+30'];

    bucket.total += 1;
    if (ev.fsrsRating >= 3) {
      bucket.retained += 1;
    }
  }

  return (['D+1', 'D+7', 'D+30'] as const).map((w) => ({
    window: w,
    label: buckets[w].label,
    total: buckets[w].total,
    retained: buckets[w].retained,
    rate:
      buckets[w].total > 0
        ? Number((buckets[w].retained / buckets[w].total).toFixed(4))
        : null,
  }));
}

export interface ErrorIntelligenceSummary {
  totalDiagnosed: number;
  breakdown: Array<{
    code: ErrorCode;
    label: string;
    count: number;
    pct: number;
    intervention: string;
  }>;
  pedagogicalConclusion: string;
}

export function computeErrorIntelligence(
  errorDistribution: Array<{ code: ErrorCode; count: number }>
): ErrorIntelligenceSummary {
  const total = errorDistribution.reduce((acc, e) => acc + e.count, 0);
  if (total === 0) {
    return {
      totalDiagnosed: 0,
      breakdown: [],
      pedagogicalConclusion:
        'Ainda não há erros ou chutes diagnosticados. Confirme a causa E1–E9 ao responder questões para ativar recomendações direcionadas.',
    };
  }

  const sorted = [...errorDistribution].sort((a, b) => b.count - a.count);
  const breakdown = sorted.map((e) => {
    const meta = ERROR_TAXONOMY[e.code];
    return {
      code: e.code,
      label: meta.label,
      count: e.count,
      pct: Math.round((e.count / total) * 100),
      intervention: meta.intervention,
    };
  });

  const top = breakdown[0]!;
  const second = breakdown[1];
  const conclusion = second
    ? `Seu principal gargalo atual é ${top.code} (${top.label}, ${top.pct}%), seguido de ${second.code} (${second.label}, ${second.pct}%). Ação prioritária: ${top.intervention}`
    : `Seu principal gargalo atual é ${top.code} (${top.label}, ${top.pct}%). Ação prioritária: ${top.intervention}`;

  return {
    totalDiagnosed: total,
    breakdown,
    pedagogicalConclusion: conclusion,
  };
}

export interface ReadinessIndexResult {
  score: number; // 0..100
  projectedExamScore: number | null; // 0..100 (weighted by expectedQuestions)
  disclaimer: string;
  components: Array<{
    key: string;
    label: string;
    weightPct: number;
    valuePct: number | null;
    contribution: number;
  }>;
  benchmarks: Array<{
    score: number;
    label: string;
    detail: string;
  }>;
}

export function computeReadinessIndex(input: {
  totalSkills: number;
  diagnosedSkills: number;
  consolidatedOrDominatedSkills: number;
  weightedUnseenAccuracy: number | null;
  retentionRate: number | null;
  submittedExamsCount: number;
  bestExamPct: number | null;
  activeLearningDays30d: number;
  weeklyDaysTarget: number;
  benchmarksOverride?: ReadinessIndexResult['benchmarks'];
}): ReadinessIndexResult {
  const coveragePct =
    input.totalSkills > 0
      ? Math.min(1, input.diagnosedSkills / input.totalSkills)
      : 0;
  const accuracyPct = input.weightedUnseenAccuracy ?? 0;
  const masteryPct =
    input.totalSkills > 0
      ? Math.min(
          1,
          (input.consolidatedOrDominatedSkills / input.totalSkills) * 0.7 +
            (input.retentionRate ?? 0) * 0.3
        )
      : 0;
  const examsPct =
    input.submittedExamsCount > 0
      ? Math.min(
          1,
          Math.min(1, input.submittedExamsCount / 4) * 0.5 +
            (input.bestExamPct ?? 0) * 0.5
        )
      : 0;
  const monthlyTarget = Math.max(4, input.weeklyDaysTarget * 4);
  const consistencyPct = Math.min(1, input.activeLearningDays30d / monthlyTarget);

  const components = [
    {
      key: 'coverage',
      label: 'Cobertura do edital',
      weightPct: 15,
      valuePct: Math.round(coveragePct * 100),
      contribution: Number((coveragePct * 15).toFixed(1)),
    },
    {
      key: 'accuracy',
      label: 'Precisão inédita ponderada',
      weightPct: 35,
      valuePct:
        input.weightedUnseenAccuracy !== null
          ? Math.round(input.weightedUnseenAccuracy * 100)
          : null,
      contribution: Number((accuracyPct * 35).toFixed(1)),
    },
    {
      key: 'mastery',
      label: 'Domínio e retenção',
      weightPct: 25,
      valuePct: Math.round(masteryPct * 100),
      contribution: Number((masteryPct * 25).toFixed(1)),
    },
    {
      key: 'exams',
      label: 'Simulados completos',
      weightPct: 15,
      valuePct:
        input.submittedExamsCount > 0 ? Math.round(examsPct * 100) : null,
      contribution: Number((examsPct * 15).toFixed(1)),
    },
    {
      key: 'consistency',
      label: 'Constância em 30 dias',
      weightPct: 10,
      valuePct: Math.round(consistencyPct * 100),
      contribution: Number((consistencyPct * 10).toFixed(1)),
    },
  ];

  const score = Math.round(
    components.reduce((acc, c) => acc + c.contribution, 0)
  );

  return {
    score,
    projectedExamScore:
      input.weightedUnseenAccuracy !== null
        ? Math.round(input.weightedUnseenAccuracy * 100)
        : null,
    disclaimer:
      'Mede seu nível atual de preparo pelo histórico real — não representa probabilidade de aprovação.',
    components,
    benchmarks: input.benchmarksOverride ?? [
      {
        score: 60,
        label: 'Mínimo edital',
        detail: 'Eliminatório SAEB 02/2022',
      },
      {
        score: 73,
        label: 'Faixa corte redação',
        detail: 'Histórico FCC 2023 (68–78 pts conforme CPR)',
      },
      {
        score: 82,
        label: 'Margem tática PMBA 90',
        detail: 'Referência de segurança competitiva',
      },
    ],
  };
}
