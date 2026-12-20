import { describe, expect, it } from 'vitest';
import type { OverviewWithReviews } from '@/modules/analytics/analytics-service';
import {
  DAILY_QUOTES,
  buildDailyBriefing,
  selectDailyQuote,
} from './daily-briefing';

function makeBaseOverview(overrides?: Partial<OverviewWithReviews>): OverviewWithReviews {
  return {
    totalResponses: 0,
    uniqueQuestions: 0,
    unseenCount: 0,
    repeatedCount: 0,
    unseenCorrectCount: 0,
    unseenChutesCount: 0,
    unseenReliableTotal: 0,
    unseenReliableCorrect: 0,
    reliableUnseenAccuracy: null,
    rawUnseenAccuracy: null,
    repeatedAccuracy: null,
    averageDurationSeconds: null,
    errorDistribution: [],
    bySubject: [],
    weeklySeries: [],
    pendingReviewsToday: 0,
    ...overrides,
  };
}

describe('selectDailyQuote', () => {
  it('retorna sempre a mesma frase para a mesma data e alterna entre datas', () => {
    const q1a = selectDailyQuote('2026-12-19');
    const q1b = selectDailyQuote('2026-12-19');
    const q2 = selectDailyQuote('2026-12-20');

    expect(q1a).toEqual(q1b);
    expect(q1a.text).not.toBe(q2.text);
    expect(q2.dateKey).toBe('2026-12-20');
  });

  it('mantém banco com >= 60 citações únicas de pensadores e sem repetição em 60 dias consecutivos', () => {
    expect(DAILY_QUOTES.length).toBeGreaterThanOrEqual(60);
    const uniqueTexts = new Set(DAILY_QUOTES.map((q) => q.text.trim()));
    expect(uniqueTexts.size).toBe(DAILY_QUOTES.length);
    for (const q of DAILY_QUOTES) {
      expect(q.text.trim().length).toBeGreaterThan(15);
      expect(q.reference.trim().length).toBeGreaterThan(3);
    }

    const base = Date.UTC(2026, 11, 1);
    const seenTexts = new Set<string>();
    for (let i = 0; i < DAILY_QUOTES.length; i += 1) {
      const dt = new Date(base + i * 86400000);
      const key = dt.toISOString().slice(0, 10);
      seenTexts.add(selectDailyQuote(key).text);
    }
    expect(seenTexts.size).toBe(DAILY_QUOTES.length);
  });
});

describe('buildDailyBriefing', () => {
  it('trata estado vazio com honestidade sem inventar percentuais', () => {
    const briefing = buildDailyBriefing({
      dateKey: '2026-12-19',
      overview: makeBaseOverview(),
      todayStats: { novelReliableCount: 0, novelCorrectCount: 0 },
      heatmapSkills: [],
      errorIntelligence: {
        totalDiagnosed: 0,
        breakdown: [],
        pedagogicalConclusion: 'Sem diagnósticos ainda.',
      },
      expectedBySubjectMap: new Map(),
    });

    expect(briefing.accuracyAnalysis.hasData).toBe(false);
    expect(briefing.accuracyAnalysis.reliableAccuracyPct).toBeNull();
    expect(briefing.accuracyAnalysis.strongestSubject).toBeNull();
    expect(briefing.accuracyAnalysis.weakestSubject).toBeNull();
    expect(briefing.studySuggestions[0]?.href).toBe('/resolver');
  });

  it('separa chutes E9, destaca disciplina fraca/forte e sugere ações diretas', () => {
    const briefing = buildDailyBriefing({
      dateKey: '2026-12-19',
      overview: makeBaseOverview({
        unseenReliableTotal: 20,
        unseenReliableCorrect: 13,
        reliableUnseenAccuracy: 0.65,
        unseenChutesCount: 4,
        repeatedAccuracy: 0.9,
        pendingReviewsToday: 3,
        bySubject: [
          {
            subjectId: 'sub-pt',
            subjectName: 'Língua Portuguesa',
            area: 'general',
            unseenTotal: 12,
            unseenReliableTotal: 10,
            unseenReliableCorrect: 9,
            reliableAccuracy: 0.9,
            chutesCount: 2,
          },
          {
            subjectId: 'sub-mat',
            subjectName: 'Matemática',
            area: 'general',
            unseenTotal: 12,
            unseenReliableTotal: 10,
            unseenReliableCorrect: 4,
            reliableAccuracy: 0.4,
            chutesCount: 2,
          },
        ],
      }),
      todayStats: { novelReliableCount: 5, novelCorrectCount: 3 },
      heatmapSkills: [
        {
          skillId: 'sk-mat-1',
          skillCode: 'MAT-PORC-01',
          skillName: 'Porcentagem',
          subjectId: 'sub-mat',
          subjectName: 'Matemática',
          area: 'general',
          state: 'critica',
          reliableAccuracy: 0.35,
          sampleCurrent: 8,
          sampleTarget: 20,
          fsrsStability: 1.2,
          lastAnsweredAt: null,
        },
      ],
      errorIntelligence: {
        totalDiagnosed: 6,
        breakdown: [
          {
            code: 'E2',
            label: 'Esquecimento',
            count: 3,
            pct: 50,
            intervention: 'Reforçar ciclo de recuperação espaçada (FSRS).',
          },
        ],
        pedagogicalConclusion: 'Gargalo em E2.',
      },
      expectedBySubjectMap: new Map([
        ['sub-pt', 14],
        ['sub-mat', 8],
      ]),
    });

    expect(briefing.accuracyAnalysis.hasData).toBe(true);
    expect(briefing.accuracyAnalysis.reliableAccuracyPct).toBe(65);
    expect(briefing.accuracyAnalysis.chutesCount).toBe(4);
    expect(briefing.accuracyAnalysis.todayAccuracyPct).toBe(60);
    expect(briefing.accuracyAnalysis.strongestSubject?.subjectName).toBe(
      'Língua Portuguesa'
    );
    expect(briefing.accuracyAnalysis.weakestSubject?.subjectName).toBe('Matemática');
    expect(briefing.accuracyAnalysis.summaryLine).toContain(
      '4 acertos no chute ficaram fora da taxa real.'
    );

    const hrefs = briefing.studySuggestions.map((s) => s.href);
    expect(hrefs).toContain('/resolver?subjectId=sub-mat&autostart=1');
    expect(hrefs).toContain('/revisoes');
    expect(briefing.studySuggestions[0]?.rationale).toContain('Porcentagem');
  });
});
