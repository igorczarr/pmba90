import { describe, expect, it } from 'vitest';
import {
  type LearnerProgressSnapshot,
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
  it('não promove para Precisão só com XP alto sem habilidade consolidada', () => {
    const res = evaluatePedagogicalLevel(
      baseSnapshot({
        totalXp: 5000,
        unseenReliableTotal: 200,
        activeLearningDays30d: 14,
        consolidatedSkillsCount: 0,
      })
    );

    expect(res.current.level).toBe(3);
    expect(res.current.name).toBe('Consistência');
    expect(res.next?.level).toBe(4);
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

  it('não utiliza patentes oficiais da PMBA nos níveis pedagógicos', () => {
    const res = evaluatePedagogicalLevel(baseSnapshot());
    expect(res.current.name).toBe('Iniciante');
    expect(res.current.name).not.toMatch(/soldado|cabo|sargento|oficial/i);
  });
});
