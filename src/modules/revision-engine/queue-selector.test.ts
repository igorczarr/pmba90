import { describe, expect, it } from 'vitest';
import {
  type CandidateQuestion,
  selectReviewQuestionForSkill,
} from './queue-selector';

const CANDIDATES: CandidateQuestion[] = [
  {
    questionId: 'q1',
    questionVersionId: 'qv1',
    stem: 'Questão 1',
    subjectName: 'Português',
    originType: 'official',
    boardName: 'FCC',
  },
  {
    questionId: 'q2',
    questionVersionId: 'qv2',
    stem: 'Questão 2',
    subjectName: 'Português',
    originType: 'ai_generated',
    boardName: 'PMBA90',
  },
];

describe('queue-selector (Inédita-First)', () => {
  it('prioriza questão nunca vista antes de qualquer repetida', () => {
    const selected = selectReviewQuestionForSkill(CANDIDATES, [
      {
        questionId: 'q1',
        lastAnsweredAt: new Date('2026-12-01T10:00:00Z'),
        lastWasCorrect: false,
        lastWasChute: false,
      },
    ]);

    expect(selected?.question.questionId).toBe('q2');
    expect(selected?.isUnseen).toBe(true);
    expect(selected?.isFallbackRepeated).toBe(false);
    expect(selected?.notice).toBeNull();
  });

  it('faz fallback transparente priorizando errada/chute mais antiga quando esgota inéditas', () => {
    const selected = selectReviewQuestionForSkill(CANDIDATES, [
      {
        questionId: 'q1',
        lastAnsweredAt: new Date('2026-12-01T10:00:00Z'),
        lastWasCorrect: true,
        lastWasChute: false,
      },
      {
        questionId: 'q2',
        lastAnsweredAt: new Date('2026-12-05T10:00:00Z'),
        lastWasCorrect: false,
        lastWasChute: false,
      },
    ]);

    expect(selected?.question.questionId).toBe('q2');
    expect(selected?.isUnseen).toBe(false);
    expect(selected?.isFallbackRepeated).toBe(true);
    expect(selected?.notice).toContain('não soma na precisão inédita');
  });
});
