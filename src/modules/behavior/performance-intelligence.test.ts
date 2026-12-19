import { describe, expect, it } from 'vitest';
import {
  classifyCompetencyState,
  computeErrorIntelligence,
  computeReadinessIndex,
  computeRetentionWindows,
} from './performance-intelligence';

describe('performance intelligence engine', () => {
  it('classifica estados de competência incluindo dominada com FSRS confirmado', () => {
    expect(
      classifyCompetencyState({
        unseenTotal: 0,
        mastery: {
          status: 'amostra_insuficiente',
          reliableAccuracy: null,
          rawAccuracy: null,
          sampleProgress: { current: 0, target: 20 },
          reasons: [],
        },
        fsrsReps: 0,
        fsrsStability: 0,
      })
    ).toBe('nao_diagnosticada');

    expect(
      classifyCompetencyState({
        unseenTotal: 22,
        mastery: {
          status: 'consolidada',
          reliableAccuracy: 0.88,
          rawAccuracy: 0.88,
          sampleProgress: { current: 22, target: 20 },
          reasons: [],
        },
        fsrsReps: 3,
        fsrsStability: 12,
      })
    ).toBe('dominada');
  });

  it('calcula retenção D+1, D+7 e D+30 sem inventar taxa quando vazio', () => {
    const base = new Date('2026-12-01T12:00:00Z');
    const windows = computeRetentionWindows([
      {
        previousAnsweredAt: base,
        reviewedAt: new Date('2026-12-03T12:00:00Z'), // 2d -> D+1
        fsrsRating: 3,
      },
      {
        previousAnsweredAt: base,
        reviewedAt: new Date('2026-12-10T12:00:00Z'), // 9d -> D+7
        fsrsRating: 1,
      },
    ]);

    expect(windows.find((w) => w.window === 'D+1')?.rate).toBe(1);
    expect(windows.find((w) => w.window === 'D+7')?.rate).toBe(0);
    expect(windows.find((w) => w.window === 'D+30')?.rate).toBeNull();
  });

  it('gera conclusão pedagógica em Error Intelligence e Readiness transparente', () => {
    const err = computeErrorIntelligence([
      { code: 'E2', count: 6 },
      { code: 'E9', count: 4 },
    ]);
    expect(err.totalDiagnosed).toBe(10);
    expect(err.pedagogicalConclusion).toContain('E2');

    const ready = computeReadinessIndex({
      totalSkills: 30,
      diagnosedSkills: 15,
      consolidatedOrDominatedSkills: 3,
      weightedUnseenAccuracy: 0.72,
      retentionRate: 0.8,
      submittedExamsCount: 2,
      bestExamPct: 0.75,
      activeLearningDays30d: 12,
      weeklyDaysTarget: 6,
    });
    expect(ready.score).toBeGreaterThan(0);
    expect(ready.score).toBeLessThanOrEqual(100);
    expect(ready.projectedExamScore).toBe(72);
    expect(ready.disclaimer).toContain('não representa probabilidade');
  });
});
