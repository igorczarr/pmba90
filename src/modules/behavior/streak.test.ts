import { describe, expect, it } from 'vitest';
import { computeStreakAndHeatmap, type StreakResponseInput } from './streak';

function makeQualified(isoDate: string, count: number): StreakResponseInput[] {
  return Array.from({ length: count }, () => ({
    answeredAt: new Date(isoDate),
    isFirstSeen: true,
    confidenceLevel: 3,
    isCorrect: true,
    attemptMode: 'practice',
  }));
}

describe('computeStreakAndHeatmap', () => {
  it('valida dia com >= 5 respostas qualificadas e ignora chutes E9', () => {
    const now = new Date('2026-12-19T15:00:00Z'); // 12:00 Bahia
    const responses: StreakResponseInput[] = [
      // 4 qualificadas + 3 chutes hoje -> NÃO deve validar dia
      ...makeQualified('2026-12-19T14:00:00Z', 4),
      ...Array.from({ length: 3 }, () => ({
        answeredAt: new Date('2026-12-19T14:10:00Z'),
        isFirstSeen: true,
        confidenceLevel: 1,
        isCorrect: true,
        attemptMode: 'practice' as const,
      })),
      // Ontem: 5 qualificadas -> válido
      ...makeQualified('2026-12-18T14:00:00Z', 5),
    ];

    const res = computeStreakAndHeatmap({
      responses,
      submittedExams: [],
      scheduledRestWeekday: null,
      now,
    });

    expect(res.todayValid).toBe(false);
    expect(res.todayQualifiedCount).toBe(4);
    expect(res.currentStreak).toBe(1);
    expect(res.dailyHeatmap90d).toHaveLength(90);
    expect(res.dailyHeatmap90d.at(-1)?.status).toBe('partial');
  });

  it('preserva streak no dia de descanso programado (domingo = 0)', () => {
    // 2026-12-19 é sábado; 2026-12-13 é domingo
    const now = new Date('2026-12-15T15:00:00Z'); // terça-feira
    const responses: StreakResponseInput[] = [
      ...makeQualified('2026-12-15T14:00:00Z', 5), // terça
      ...makeQualified('2026-12-14T14:00:00Z', 5), // segunda
      // domingo 2026-12-13 sem estudo (descanso programado!)
      ...makeQualified('2026-12-12T14:00:00Z', 5), // sábado
    ];

    const res = computeStreakAndHeatmap({
      responses,
      submittedExams: [],
      scheduledRestWeekday: 0,
      now,
    });

    expect(res.currentStreak).toBe(3);
    expect(res.longestStreak).toBe(3);
    const sunday = res.dailyHeatmap90d.find((d) => d.date === '2026-12-13');
    expect(sunday?.status).toBe('rest');
  });

  it('valida dia com simulado finalizado mesmo sem 5 questões inéditas', () => {
    const now = new Date('2026-12-19T15:00:00Z');
    const res = computeStreakAndHeatmap({
      responses: [],
      submittedExams: [{ submittedAt: new Date('2026-12-19T13:00:00Z') }],
      scheduledRestWeekday: null,
      now,
    });

    expect(res.todayValid).toBe(true);
    expect(res.currentStreak).toBe(1);
  });

  it('quebra streak após 2 dias seguidos sem treino nem descanso', () => {
    const now = new Date('2026-12-19T15:00:00Z');
    const responses = [
      ...makeQualified('2026-12-16T14:00:00Z', 5),
      ...makeQualified('2026-12-15T14:00:00Z', 5),
    ];

    const res = computeStreakAndHeatmap({
      responses,
      submittedExams: [],
      scheduledRestWeekday: null,
      now,
    });

    expect(res.currentStreak).toBe(0);
    expect(res.longestStreak).toBe(2);
  });
});
