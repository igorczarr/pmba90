import type { MissionBlockSpec } from '@/db/schema';

export interface SkillCandidateInput {
  skillId: string;
  skillCode: string;
  skillName: string;
  subjectId: string;
  subjectName: string;
  expectedQuestionsInExam: number;
  unseenAvailable: number;
  unseenReliableTotal: number;
  reliableAccuracy: number | null;
  recentRecurrenceRate: number;
  chutesCount: number;
  isDueForReview: boolean;
  overdueDays: number;
  lapses: number;
  masteryStatus:
    | 'amostra_insuficiente'
    | 'prioridade_alta'
    | 'em_desenvolvimento'
    | 'consolidada';
}

export interface ScoredSkillCandidate extends SkillCandidateInput {
  score: number;
  breakdown: {
    U: number; // urgência de revisão
    I: number; // importância no edital
    D: number; // deficiência identificada
    G: number; // ganho esperado
    N: number; // novidade / exploração
    T: number; // compatibilidade com tempo disponível
  };
  primaryKind: 'review' | 'weakness' | 'novel_explore';
  primaryReason: string;
}

export interface NextBestActionPlan {
  durationMinutes: number;
  totalQuestions: number;
  blocks: MissionBlockSpec[];
  rationale: string;
  scoreBreakdown: {
    weights: { U: number; I: number; D: number; G: number; N: number; T: number };
    topSkills: Array<{ skillCode: string; score: number; kind: string }>;
  };
  alternative: {
    durationMinutes: number;
    blocks: MissionBlockSpec[];
    rationale: string;
  };
}

export const NBA_WEIGHTS = {
  U: 0.25,
  I: 0.25,
  D: 0.2,
  G: 0.15,
  N: 0.1,
  T: 0.05,
} as const;

const QUESTIONS_BY_WINDOW: Record<number, number> = {
  5: 3,
  10: 6,
  20: 12,
  40: 22,
};

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

export function scoreSkillCandidates(
  candidates: SkillCandidateInput[],
  durationMinutes: number
): ScoredSkillCandidate[] {
  const maxExpected = Math.max(
    1,
    ...candidates.map((c) => c.expectedQuestionsInExam || 1)
  );

  return candidates
    .filter((c) => c.unseenAvailable > 0 || c.isDueForReview)
    .map((c) => {
      const U = c.isDueForReview
        ? clamp01(0.55 + Math.min(0.35, c.overdueDays * 0.08) + Math.min(0.1, c.lapses * 0.05))
        : 0;

      const I = clamp01((c.expectedQuestionsInExam || 4) / maxExpected);

      const D =
        c.reliableAccuracy !== null
          ? clamp01(
              (1 - c.reliableAccuracy) * 0.75 +
                c.recentRecurrenceRate * 0.2 +
                Math.min(0.15, c.chutesCount * 0.03)
            )
          : 0.35; // incerteza moderada estimula diagnóstico

      const nearConsolidation =
        c.unseenReliableTotal >= 10 && c.unseenReliableTotal < 20 ? 0.85 : 0.45;
      const G =
        c.masteryStatus === 'prioridade_alta'
          ? 0.95
          : c.masteryStatus === 'em_desenvolvimento'
            ? nearConsolidation
            : c.masteryStatus === 'amostra_insuficiente'
              ? 0.65
              : 0.2;

      const N =
        c.unseenReliableTotal === 0
          ? 1
          : c.unseenReliableTotal < 10
            ? 0.75
            : c.unseenReliableTotal < 20
              ? 0.45
              : 0.15;

      const T =
        durationMinutes <= 10
          ? c.isDueForReview
            ? 1
            : 0.7
          : c.unseenAvailable >= 5
            ? 1
            : 0.6;

      const score = Number(
        (
          NBA_WEIGHTS.U * U +
          NBA_WEIGHTS.I * I +
          NBA_WEIGHTS.D * D +
          NBA_WEIGHTS.G * G +
          NBA_WEIGHTS.N * N +
          NBA_WEIGHTS.T * T
        ).toFixed(4)
      );

      let primaryKind: ScoredSkillCandidate['primaryKind'] = 'novel_explore';
      let primaryReason = `Habilidade ainda com pouca amostra (${c.unseenReliableTotal}/20 inéditas) e relevância no edital.`;

      if (c.isDueForReview) {
        primaryKind = 'review';
        primaryReason =
          c.overdueDays > 0
            ? `Revisão atrasada há ${c.overdueDays} ${c.overdueDays === 1 ? 'dia' : 'dias'} para evitar esquecimento.`
            : 'Revisão programada para hoje.';
      } else if (
        c.masteryStatus === 'prioridade_alta' ||
        (c.reliableAccuracy !== null && c.reliableAccuracy < 0.65)
      ) {
        primaryKind = 'weakness';
        const accPct =
          c.reliableAccuracy !== null
            ? `${Math.round(c.reliableAccuracy * 100)}%`
            : 'baixa';
        primaryReason = `Precisão inédita confiável em ${accPct} — prioridade para eliminar lacuna.`;
      }

      return {
        ...c,
        score,
        breakdown: {
          U: Number(U.toFixed(3)),
          I: Number(I.toFixed(3)),
          D: Number(D.toFixed(3)),
          G: Number(G.toFixed(3)),
          N: Number(N.toFixed(3)),
          T: Number(T.toFixed(3)),
        },
        primaryKind,
        primaryReason,
      };
    })
    .sort((a, b) => b.score - a.score);
}

function allocateBlocks(
  picks: ScoredSkillCandidate[],
  durationMinutes: number,
  targetQuestions: number,
  prefix: string
): MissionBlockSpec[] {
  if (picks.length === 0) {
    return [
      {
        id: `${prefix}-mixed-1`,
        kind: 'mixed',
        label: 'Bateria diagnóstica mista',
        durationMinutes,
        questionCount: targetQuestions,
        reason: 'Exploração transversal em questões inéditas do Banco Comentado.',
      },
    ];
  }

  const count = picks.length;
  const baseQ = Math.floor(targetQuestions / count);
  let remQ = targetQuestions - baseQ * count;
  const baseMin = Math.floor(durationMinutes / count);
  let remMin = durationMinutes - baseMin * count;

  return picks.map((p, idx) => {
    const q = Math.max(1, baseQ + (remQ > 0 ? 1 : 0));
    if (remQ > 0) remQ -= 1;
    const m = Math.max(2, baseMin + (remMin > 0 ? 1 : 0));
    if (remMin > 0) remMin -= 1;

    const kindLabel =
      p.primaryKind === 'review'
        ? 'Revisão agendada'
        : p.primaryKind === 'weakness'
          ? 'Recuperação dirigida'
          : 'Questões inéditas';

    return {
      id: `${prefix}-${idx + 1}`,
      kind: p.primaryKind,
      label: `${kindLabel} · ${p.subjectName}`,
      subjectId: p.subjectId,
      subjectName: p.subjectName,
      skillId: p.skillId,
      skillCode: p.skillCode,
      durationMinutes: m,
      questionCount: q,
      reason: `${p.skillName}: ${p.primaryReason}`,
    };
  });
}

export function buildNextBestAction(
  candidates: SkillCandidateInput[],
  requestedMinutes = 20
): NextBestActionPlan {
  const validWindow = [5, 10, 20, 40].includes(requestedMinutes)
    ? requestedMinutes
    : 20;
  const targetQuestions = QUESTIONS_BY_WINDOW[validWindow] ?? 12;
  const maxBlocks = validWindow <= 5 ? 1 : validWindow <= 10 ? 2 : 3;

  const ranked = scoreSkillCandidates(candidates, validWindow);

  // Stage 3/4: Pick diverse subjects first (avoid overloading a single discipline)
  const primaryPicks: ScoredSkillCandidate[] = [];
  const usedSubjects = new Set<string>();
  const usedSkills = new Set<string>();

  for (const cand of ranked) {
    if (primaryPicks.length >= maxBlocks) break;
    if (usedSubjects.has(cand.subjectId)) continue;
    primaryPicks.push(cand);
    usedSubjects.add(cand.subjectId);
    usedSkills.add(cand.skillId);
  }

  // Fallback fill if fewer unique subjects available
  if (primaryPicks.length < maxBlocks) {
    for (const cand of ranked) {
      if (primaryPicks.length >= maxBlocks) break;
      if (usedSkills.has(cand.skillId)) continue;
      primaryPicks.push(cand);
      usedSkills.add(cand.skillId);
    }
  }

  const blocks = allocateBlocks(primaryPicks, validWindow, targetQuestions, 'nba');

  const rationaleParts: string[] = [];
  if (primaryPicks.some((p) => p.primaryKind === 'review')) {
    rationaleParts.push('há revisões programadas para proteger o que você já domina');
  }
  if (primaryPicks.some((p) => p.primaryKind === 'weakness')) {
    rationaleParts.push('existem lacunas de precisão em habilidades relevantes do edital');
  }
  if (primaryPicks.some((p) => p.primaryKind === 'novel_explore')) {
    rationaleParts.push('incluímos exploração em inéditas para calibrar seu diagnóstico');
  }

  const rationale =
    rationaleParts.length > 0
      ? `Missão montada para ${validWindow} min porque ${rationaleParts.join(', ')}.`
      : `Missão equilibrada de ${validWindow} min priorizando questões inéditas do edital SAEB 02/2022.`;

  // Build autonomous alternative plan from distinct subjects/skills
  const altPicks: ScoredSkillCandidate[] = [];
  const altSubjects = new Set<string>();
  for (const cand of ranked) {
    if (altPicks.length >= maxBlocks) break;
    if (usedSkills.has(cand.skillId)) continue;
    if (altSubjects.has(cand.subjectId)) continue;
    altPicks.push(cand);
    altSubjects.add(cand.subjectId);
  }
  if (altPicks.length === 0) {
    altPicks.push(...ranked.slice(1, 1 + maxBlocks));
  }

  const altBlocks = allocateBlocks(altPicks, validWindow, targetQuestions, 'alt');
  const altRationale =
    altPicks.length > 0
      ? `Alternativa focada em ${altPicks.map((p) => p.subjectName).join(' e ')} para variar o estímulo mantendo o objetivo diário.`
      : `Alternativa mista de ${validWindow} min em disciplinas diferentes.`;

  return {
    durationMinutes: validWindow,
    totalQuestions: blocks.reduce((acc, b) => acc + b.questionCount, 0),
    blocks,
    rationale,
    scoreBreakdown: {
      weights: { ...NBA_WEIGHTS },
      topSkills: primaryPicks.map((p) => ({
        skillCode: p.skillCode,
        score: p.score,
        kind: p.primaryKind,
      })),
    },
    alternative: {
      durationMinutes: validWindow,
      blocks: altBlocks,
      rationale: altRationale,
    },
  };
}
