import type { DailyPlanQueueItem, DailyTimeAllocation } from '@/db/schema';
import type { ScoredSkillCandidate } from '@/modules/behavior/next-best-action';

export type UnitProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'studied'
  | 'validated';

export interface UnitValidationInput {
  lessonReadAt: Date | null;
  videoWatchedSeconds: number;
  noteWordCount: number;
  activeRecallFilledCount: number;
  minUnseenQuestions: number;
  minReliableAccuracy: number;
  requiresNote: boolean;
  skillUnseenReliableTotal: number;
  skillReliableAccuracy: number | null;
  skillMasteryStatus:
    | 'amostra_insuficiente'
    | 'prioridade_alta'
    | 'em_desenvolvimento'
    | 'consolidada'
    | null;
}

export interface StudyUnitScheduleInput {
  id: string;
  code: string;
  slug: string;
  title: string;
  subjectId: string;
  subjectName: string;
  skillId: string | null;
  skillCode: string | null;
  curriculumScope:
    | 'especifico_pmba'
    | 'nucleo_comum_regional'
    | 'complementar'
    | 'atualidades'
    | 'repertorio_redacao'
    | 'formacao_profissional';
  priority: 'high' | 'medium' | 'low';
  estimatedMinutes: number;
  displayOrder: number;
  validationStatus: UnitProgressStatus;
  lessonReadAt: Date | null;
  noteCompletedAt: Date | null;
  lastInteractedAt: Date | null;
  recentErrorCount: number;
}

export interface AdaptiveDailyScheduleResult {
  primaryUnit: StudyUnitScheduleInput | null;
  alternativeUnit: StudyUnitScheduleInput | null;
  rationale: string;
  timeAllocation: DailyTimeAllocation;
  upcomingQueue: DailyPlanQueueItem[];
}

export function hasValidStudyNote(
  noteWordCount: number,
  activeRecallFilledCount: number
): boolean {
  return noteWordCount >= 30 || activeRecallFilledCount >= 2;
}

/**
 * Computes pedagogical validation status for a study unit.
 * Video watching alone NEVER grants `studied` or `validated` mastery (ADR-008).
 */
export function computeUnitValidationStatus(
  input: UnitValidationInput
): UnitProgressStatus {
  const noteOk = hasValidStudyNote(
    input.noteWordCount,
    input.activeRecallFilledCount
  );
  const questionsOk =
    input.skillMasteryStatus === 'consolidada' ||
    (input.skillUnseenReliableTotal >= input.minUnseenQuestions &&
      (input.skillReliableAccuracy ?? 0) >= input.minReliableAccuracy);

  if ((!input.requiresNote || noteOk) && questionsOk) {
    return 'validated';
  }
  if (input.lessonReadAt && noteOk) {
    return 'studied';
  }
  if (
    input.lessonReadAt ||
    input.videoWatchedSeconds > 0 ||
    input.noteWordCount > 0 ||
    input.activeRecallFilledCount > 0
  ) {
    return 'in_progress';
  }
  return 'not_started';
}

/**
 * Splits daily target minutes into realistic study blocks across the 4 steps.
 */
export function allocateDailyStudyMinutes(
  dailyMinutesTarget: number
): DailyTimeAllocation {
  const clamped = Math.max(20, Math.min(240, Math.round(dailyMinutesTarget || 45)));
  const readingMinutes = Math.max(6, Math.round(clamped * 0.28));
  const videoMinutes = Math.max(6, Math.round(clamped * 0.3));
  const summaryMinutes = Math.max(4, Math.round(clamped * 0.16));
  const questionsMinutes = Math.max(4, clamped - readingMinutes - videoMinutes - summaryMinutes);
  const questionsTarget = Math.max(5, Math.min(25, Math.round(questionsMinutes * 0.75) + 4));

  return {
    readingMinutes,
    videoMinutes,
    summaryMinutes,
    questionsMinutes,
    questionsTarget,
  };
}

function buildUnitReason(
  unit: StudyUnitScheduleInput,
  candidate: ScoredSkillCandidate | undefined
): string {
  if (candidate?.isDueForReview) {
    return `Revisão vencida em ${unit.subjectName}: reforce a aula, atualize o resumo e valide em inéditas.`;
  }
  if (candidate && candidate.reliableAccuracy !== null && candidate.reliableAccuracy < 0.7) {
    const pct = Math.round(candidate.reliableAccuracy * 100);
    return `Atenção prioritária (${pct}% de acertos confiáveis em ${unit.subjectName}): revisar teoria e treinar inéditas.`;
  }
  if (unit.recentErrorCount >= 2 && unit.lessonReadAt) {
    return `Erros recorrentes recentes em ${unit.subjectName}: vale retomar os exemplos e refazer seu resumo.`;
  }
  if (unit.curriculumScope === 'especifico_pmba' && unit.validationStatus !== 'validated') {
    return `Conteúdo específico do edital PMBA ainda não validado com resumo e questões inéditas.`;
  }
  if (unit.validationStatus === 'in_progress') {
    return `Unidade já iniciada: conclua o resumo e responda o bloco de inéditas para validar.`;
  }
  if (unit.validationStatus === 'studied') {
    return `Resumo pronto: falta validar em questões inéditas sem chute.`;
  }
  if (unit.validationStatus === 'validated') {
    return `Unidade já validada; manter em rotação para revisão de retenção.`;
  }
  return `Avanço no núcleo de ${unit.subjectName} priorizado pelo peso da disciplina no edital.`;
}

export function buildAdaptiveDailySchedule(params: {
  units: StudyUnitScheduleInput[];
  skillCandidates: ScoredSkillCandidate[];
  dailyMinutesTarget: number;
  unitSlugOverride?: string | null;
}): AdaptiveDailyScheduleResult {
  const timeAllocation = allocateDailyStudyMinutes(params.dailyMinutesTarget);
  if (params.units.length === 0) {
    return {
      primaryUnit: null,
      alternativeUnit: null,
      rationale: 'Nenhuma unidade publicada disponível no momento.',
      timeAllocation,
      upcomingQueue: [],
    };
  }

  const candidateBySkill = new Map(
    params.skillCandidates.map((c) => [c.skillId, c])
  );

  const scored = params.units.map((unit) => {
    const candidate = unit.skillId ? candidateBySkill.get(unit.skillId) : undefined;
    let score = candidate ? candidate.score : 0.35;

    if (unit.priority === 'high') score += 0.1;
    else if (unit.priority === 'medium') score += 0.04;

    if (unit.validationStatus !== 'validated') score += 0.25;
    if (unit.validationStatus === 'in_progress') score += 0.12;
    if (unit.validationStatus === 'studied') score += 0.08;
    if (unit.curriculumScope === 'especifico_pmba') score += 0.08;

    // Re-prioritize read units when the linked skill shows relapse or repeated errors
    if (
      unit.lessonReadAt &&
      ((candidate?.isDueForReview ?? false) ||
        (candidate?.lapses ?? 0) > 0 ||
        unit.recentErrorCount >= 2)
    ) {
      score += 0.2;
    }

    if (unit.validationStatus === 'validated' && !(candidate?.isDueForReview ?? false)) {
      score -= 0.45;
    }

    const roundedScore = Math.round(score * 1000) / 1000;
    return {
      unit,
      candidate,
      score: roundedScore,
      reason: buildUnitReason(unit, candidate),
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.unit.displayOrder - b.unit.displayOrder;
  });

  const override = params.unitSlugOverride
    ? scored.find((s) => s.unit.slug === params.unitSlugOverride)
    : undefined;
  const primary = override ?? scored[0]!;

  // Interleaving: pick an alternative from a different subject whenever possible
  const alternative =
    scored.find(
      (s) =>
        s.unit.id !== primary.unit.id &&
        s.unit.subjectId !== primary.unit.subjectId
    ) ??
    scored.find((s) => s.unit.id !== primary.unit.id) ??
    null;

  const upcomingQueue: DailyPlanQueueItem[] = scored
    .filter((s) => s.unit.id !== primary.unit.id)
    .slice(0, 5)
    .map((s) => ({
      studyUnitId: s.unit.id,
      unitCode: s.unit.code,
      title: s.unit.title,
      subjectName: s.unit.subjectName,
      skillCode: s.unit.skillCode,
      priorityScore: s.score,
      reason: s.reason,
      estimatedMinutes: s.unit.estimatedMinutes,
    }));

  return {
    primaryUnit: primary.unit,
    alternativeUnit: alternative?.unit ?? null,
    rationale: primary.reason,
    timeAllocation,
    upcomingQueue,
  };
}
