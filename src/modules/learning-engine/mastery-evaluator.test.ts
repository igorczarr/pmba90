import { describe, expect, it } from 'vitest';
import { evaluateSkillMastery } from './mastery-evaluator';

describe('mastery-evaluator', () => {
  it('bloqueia falso positivo de domínio quando amostra confiável < 20', () => {
    const res = evaluateSkillMastery({
      unseenReliableCorrect: 10,
      unseenReliableTotal: 10,
      unseenChutesCount: 5,
      distinctSessionCount: 4,
      recentRecurrenceRate: 0,
    });
    expect(res.status).toBe('amostra_insuficiente');
    expect(res.sampleProgress).toEqual({ current: 10, target: 20 });
    expect(res.reliableAccuracy).toBe(1);
  });

  it('classifica prioridade_alta quando precisão < 55% ou reincidência > 30%', () => {
    const res = evaluateSkillMastery({
      unseenReliableCorrect: 10,
      unseenReliableTotal: 20,
      unseenChutesCount: 0,
      distinctSessionCount: 3,
      recentRecurrenceRate: 0.4,
    });
    expect(res.status).toBe('prioridade_alta');
  });

  it('declara consolidada somente com >= 80%, amostra >= 20, >= 3 sessões e baixa reincidência', () => {
    const res = evaluateSkillMastery({
      unseenReliableCorrect: 17,
      unseenReliableTotal: 20,
      unseenChutesCount: 1,
      distinctSessionCount: 3,
      recentRecurrenceRate: 0.1,
    });
    expect(res.status).toBe('consolidada');
  });
});
