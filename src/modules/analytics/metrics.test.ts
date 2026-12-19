import { describe, expect, it } from 'vitest';
import { computeOverviewMetrics } from './metrics';

describe('analytics-metrics (anti-vaidade)', () => {
  it('separa inéditas confiáveis, chutes E9 e repetidas sem inflar precisão', () => {
    const metrics = computeOverviewMetrics([
      {
        questionId: 'q1',
        subjectId: 's1',
        subjectName: 'Português',
        area: 'general',
        isCorrect: true,
        isFirstSeen: true,
        confidenceLevel: 4,
        durationSeconds: 100,
        answeredAt: new Date('2026-12-15T10:00:00Z'),
        errorCodes: [],
      },
      {
        questionId: 'q2',
        subjectId: 's1',
        subjectName: 'Português',
        area: 'general',
        isCorrect: true,
        isFirstSeen: true,
        confidenceLevel: 1, // chute E9
        durationSeconds: 40,
        answeredAt: new Date('2026-12-15T10:02:00Z'),
        errorCodes: ['E9'],
      },
      {
        questionId: 'q3',
        subjectId: 's1',
        subjectName: 'Português',
        area: 'general',
        isCorrect: false,
        isFirstSeen: true,
        confidenceLevel: 3,
        durationSeconds: 120,
        answeredAt: new Date('2026-12-15T10:05:00Z'),
        errorCodes: ['E4'],
      },
      {
        questionId: 'q3',
        subjectId: 's1',
        subjectName: 'Português',
        area: 'general',
        isCorrect: true,
        isFirstSeen: false, // repetida!
        confidenceLevel: 4,
        durationSeconds: 50,
        answeredAt: new Date('2026-12-15T12:00:00Z'),
        errorCodes: [],
      },
    ]);

    expect(metrics.totalResponses).toBe(4);
    expect(metrics.uniqueQuestions).toBe(3);
    expect(metrics.unseenCount).toBe(3);
    expect(metrics.repeatedCount).toBe(1);
    expect(metrics.unseenChutesCount).toBe(1);
    // Confiáveis inéditas: q1 (correta) e q3 (errada) -> 1/2 = 0.5
    expect(metrics.reliableUnseenAccuracy).toBe(0.5);
    // Bruta inédita: 2/3 = 0.6667
    expect(metrics.rawUnseenAccuracy).toBe(0.6667);
    expect(metrics.repeatedAccuracy).toBe(1);
  });
});
