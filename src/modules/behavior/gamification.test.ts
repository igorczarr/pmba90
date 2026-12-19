import { describe, expect, it } from 'vitest';
import {
  type LearnerProgressSnapshot,
  PEDAGOGICAL_LEVELS,
  evaluateAchievements,
  evaluatePedagogicalLevel,
} from './gamification';

function baseSnapshot(
  overrides: Partial<LearnerProgressSnapshot> = {}
): LearnerProgressSnapshot {
  return {
    totalXp: 0,
    unseenReliableTotal: 0,
    uniqueQuestions: 0,
    reliableUnseenAccuracy: null,
    activeLearningDays30d: 0,
    longestStreak: 0,
    currentStreak: 0,
    consolidatedSkillsCount: 0,
    dominatedSkillsCount: 0,
    consolidatedSubjectsCount: 0,
    submittedExamsCount: 0,
    diagnosedErrorsCount: 0,
    completedReviewsCount: 0,
    resilienceResumed: false,
    ...overrides,
  };
}

describe('gamification engine (anti-farming & separation XP vs Mastery)', () => {
  it('não promove para Soldado 2ª Classe só com XP alto sem habilidade consolidada', () => {
    const res = evaluatePedagogicalLevel(
      baseSnapshot({
        totalXp: 5000,
        unseenReliableTotal: 200,
        activeLearningDays30d: 14,
        consolidatedSkillsCount: 0,
      })
    );

    expect(res.current.level).toBe(4);
    expect(res.current.name).toBe('Aluno-Soldado');
    expect(res.next?.level).toBe(5);
    expect(res.next?.name).toBe('Soldado 2ª Classe');
    expect(res.missingMilestones.some((m) => m.includes('Habilidades'))).toBe(true);
  });

  it('exige amostra mínima e precisão >= 90% para conquista precisao_90', () => {
    const lowSample = evaluateAchievements(
      baseSnapshot({ unseenReliableTotal: 10, reliableUnseenAccuracy: 1 }),
      new Map()
    );
    expect(lowSample.find((a) => a.code === 'precisao_90')?.unlocked).toBe(false);

    const valid = evaluateAchievements(
      baseSnapshot({ unseenReliableTotal: 32, reliableUnseenAccuracy: 0.91 }),
      new Map()
    );
    expect(valid.find((a) => a.code === 'precisao_90')?.unlocked).toBe(true);
  });

  it('usa as 18 patentes derivadas PMBA de Cadete I até Coronel mantendo travas de mérito', () => {
    expect(PEDAGOGICAL_LEVELS).toHaveLength(18);
    expect(PEDAGOGICAL_LEVELS[0]?.name).toBe('Cadete I');
    expect(PEDAGOGICAL_LEVELS[0]?.code).toBe('CAD I');
    expect(PEDAGOGICAL_LEVELS[17]?.name).toBe('Coronel');
    expect(PEDAGOGICAL_LEVELS[17]?.code).toBe('CEL PM');

    const cadeteI = PEDAGOGICAL_LEVELS.find((l) => l.name === 'Cadete I');
    const soldado2 = PEDAGOGICAL_LEVELS.find((l) => l.name === 'Soldado 2ª Classe');
    const cabo = PEDAGOGICAL_LEVELS.find((l) => l.name === 'Cabo');
    const sargento1 = PEDAGOGICAL_LEVELS.find((l) => l.name === '1º Sargento');
    const aspirante = PEDAGOGICAL_LEVELS.find((l) => l.name === 'Aspirante-a-Oficial');
    const coronel = PEDAGOGICAL_LEVELS.find((l) => l.name === 'Coronel');

    expect(cadeteI && soldado2 && cabo && sargento1 && aspirante && coronel).toBeTruthy();
    expect(cadeteI!.level).toBeLessThan(soldado2!.level);
    expect(soldado2!.level).toBeLessThan(cabo!.level);
    expect(cabo!.level).toBeLessThan(sargento1!.level);
    expect(sargento1!.level).toBeLessThan(aspirante!.level);
    expect(aspirante!.level).toBeLessThan(coronel!.level);

    const res = evaluatePedagogicalLevel(baseSnapshot());
    expect(res.current.name).toBe('Cadete I');
  });
});
