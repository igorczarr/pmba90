import { describe, expect, it } from 'vitest';
import {
  computeStreakAndHeatmap,
  countWeeklyNovelReliable,
  toBahiaIsoWeekKey,
  type StreakResponseInput,
} from './streak';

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

describe('countWeeklyNovelReliable', () => {
  it('conta apenas inéditas confiáveis (>=2) dentro da semana ISO em America/Bahia', () => {
    // 2026-12-19 é sábado (semana ISO 2026-W51: seg 14/12 a dom 20/12)
    const now = new Date('2026-12-19T15:00:00Z');
    const responses = [
      // Conta: segunda da semana ISO atual
      {
        answeredAt: new Date('2026-12-14T12:00:00Z'),
        isFirstSeen: true,
        confidenceLevel: 2,
      },
      // Conta: sábado atual com confiança 3
      {
        answeredAt: new Date('2026-12-19T14:00:00Z'),
        isFirstSeen: true,
        confidenceLevel: 3,
      },
      // Ignora: chute (confiança 1)
      {
        answeredAt: new Date('2026-12-19T14:10:00Z'),
        isFirstSeen: true,
        confidenceLevel: 1,
      },
      // Ignora: questão repetida
      {
        answeredAt: new Date('2026-12-18T14:00:00Z'),
        isFirstSeen: false,
        confidenceLevel: 3,
      },
      // Ignora: semana ISO anterior (domingo 13/12)
      {
        answeredAt: new Date('2026-12-13T23:00:00Z'),
        isFirstSeen: true,
        confidenceLevel: 3,
      },
    ];

    expect(toBahiaIsoWeekKey(now)).toBe('2026-W51');
    expect(countWeeklyNovelReliable(responses, now)).toBe(2);
  });

  it('respeita virada exata de domingo 23:59 para segunda 00:01 em America/Bahia (UTC-3)', () => {
    const sundayNightBahia = new Date('2026-12-21T02:59:00Z'); // 2026-12-20 23:59 BA
    const mondayMorningBahia = new Date('2026-12-21T03:01:00Z'); // 2026-12-21 00:01 BA

    expect(toBahiaIsoWeekKey(sundayNightBahia)).toBe('2026-W51');
    expect(toBahiaIsoWeekKey(mondayMorningBahia)).toBe('2026-W52');

    const responses = [
      { answeredAt: sundayNightBahia, isFirstSeen: true, confidenceLevel: 3 },
      { answeredAt: mondayMorningBahia, isFirstSeen: true, confidenceLevel: 3 },
    ];

    expect(countWeeklyNovelReliable(responses, sundayNightBahia)).toBe(1);
    expect(countWeeklyNovelReliable(responses, mondayMorningBahia)).toBe(1);
  });
});
