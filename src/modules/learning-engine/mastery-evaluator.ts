export type MasteryStatus =
  | 'amostra_insuficiente'
  | 'prioridade_alta'
  | 'em_desenvolvimento'
  | 'consolidada';

export interface SkillMasteryInput {
  unseenReliableCorrect: number;
  unseenReliableTotal: number;
  unseenChutesCount: number;
  distinctSessionCount: number;
  recentRecurrenceRate: number;
  minSample?: number;
  minAccuracy?: number;
}

export interface SkillMasteryEvaluation {
  status: MasteryStatus;
  reliableAccuracy: number | null;
  rawAccuracy: number | null;
  sampleProgress: {
    current: number;
    target: number;
  };
  reasons: string[];
}

export function evaluateSkillMastery(
  input: SkillMasteryInput
): SkillMasteryEvaluation {
  const minSample = input.minSample ?? 20;
  const minAccuracy = input.minAccuracy ?? 0.8;

  const reliableAccuracy =
    input.unseenReliableTotal > 0
      ? Number((input.unseenReliableCorrect / input.unseenReliableTotal).toFixed(4))
      : null;

  const rawTotal = input.unseenReliableTotal + input.unseenChutesCount;
  const rawCorrect = input.unseenReliableCorrect + input.unseenChutesCount;
  const rawAccuracy =
    rawTotal > 0 ? Number((rawCorrect / rawTotal).toFixed(4)) : null;

  const reasons: string[] = [];

  if (input.unseenReliableTotal < minSample) {
    reasons.push(
      `Amostra de questões inéditas confiáveis (${input.unseenReliableTotal}/${minSample}) ainda abaixo do mínimo.`
    );
    if (input.unseenChutesCount > 0) {
      reasons.push(
        `${input.unseenChutesCount} acerto(s) por chute (E9) foram excluídos da precisão confiável.`
      );
    }
    return {
      status: 'amostra_insuficiente',
      reliableAccuracy,
      rawAccuracy,
      sampleProgress: { current: input.unseenReliableTotal, target: minSample },
      reasons,
    };
  }

  const accuracy = reliableAccuracy ?? 0;

  if (accuracy < 0.55 || input.recentRecurrenceRate > 0.3) {
    if (accuracy < 0.55) {
      reasons.push(
        `Precisão inédita confiável (${Math.round(accuracy * 100)}%) abaixo de 55%.`
      );
    }
    if (input.recentRecurrenceRate > 0.3) {
      reasons.push(
        `Taxa de reincidência elevada (${Math.round(input.recentRecurrenceRate * 100)}%).`
      );
    }
    return {
      status: 'prioridade_alta',
      reliableAccuracy,
      rawAccuracy,
      sampleProgress: { current: input.unseenReliableTotal, target: minSample },
      reasons,
    };
  }

  if (
    accuracy >= minAccuracy &&
    input.distinctSessionCount >= 3 &&
    input.recentRecurrenceRate <= 0.15
  ) {
    reasons.push(
      `Desempenho sustentado (${Math.round(accuracy * 100)}%) em ${input.distinctSessionCount} sessões distintas.`
    );
    return {
      status: 'consolidada',
      reliableAccuracy,
      rawAccuracy,
      sampleProgress: { current: input.unseenReliableTotal, target: minSample },
      reasons,
    };
  }

  if (input.distinctSessionCount < 3) {
    reasons.push(
      `Necessita consolidação em pelo menos 3 sessões distintas (atual: ${input.distinctSessionCount}).`
    );
  }
  if (accuracy < minAccuracy) {
    reasons.push(
      `Precisão inédita confiável (${Math.round(accuracy * 100)}%) em evolução rumo à meta de ${Math.round(minAccuracy * 100)}%.`
    );
  }

  return {
    status: 'em_desenvolvimento',
    reliableAccuracy,
    rawAccuracy,
    sampleProgress: { current: input.unseenReliableTotal, target: minSample },
    reasons,
  };
}
