import { describe, expect, it } from 'vitest';
import { suggestErrorDiagnoses } from './error-classifier';

describe('error-classifier', () => {
  it('sugere E9 quando acerta com confiança 1 (chute)', () => {
    const res = suggestErrorDiagnoses({
      isCorrect: true,
      confidenceLevel: 1,
      durationSeconds: 60,
      expectedSeconds: 120,
      priorCorrectCountOnSkill: 0,
    });
    expect(res.map((r) => r.errorCode)).toEqual(['E9']);
  });

  it('não sugere erro quando acerta com confiança >= 2', () => {
    const res = suggestErrorDiagnoses({
      isCorrect: true,
      confidenceLevel: 3,
      durationSeconds: 90,
      expectedSeconds: 120,
      priorCorrectCountOnSkill: 1,
    });
    expect(res).toEqual([]);
  });

  it('sugere E8 quando erra com confiança máxima (4)', () => {
    const res = suggestErrorDiagnoses({
      isCorrect: false,
      confidenceLevel: 4,
      durationSeconds: 100,
      expectedSeconds: 120,
      priorCorrectCountOnSkill: 2,
    });
    expect(res[0]?.errorCode).toBe('E8');
  });

  it('distingue E1 (desconhecimento) de E2 (esquecimento) pelo histórico na habilidade', () => {
    const e1 = suggestErrorDiagnoses({
      isCorrect: false,
      confidenceLevel: 2,
      durationSeconds: 100,
      expectedSeconds: 120,
      priorCorrectCountOnSkill: 0,
    });
    expect(e1[0]?.errorCode).toBe('E1');

    const e2 = suggestErrorDiagnoses({
      isCorrect: false,
      confidenceLevel: 2,
      durationSeconds: 100,
      expectedSeconds: 120,
      priorCorrectCountOnSkill: 3,
    });
    expect(e2[0]?.errorCode).toBe('E2');
  });

  it('adiciona E7 secundário quando tempo excede 1.8x o esperado', () => {
    const res = suggestErrorDiagnoses({
      isCorrect: false,
      confidenceLevel: 3,
      durationSeconds: 250,
      expectedSeconds: 120,
      priorCorrectCountOnSkill: 0,
    });
    expect(res.map((r) => r.errorCode)).toEqual(['E4', 'E7']);
    expect(res[1]?.isPrimary).toBe(false);
  });
});
