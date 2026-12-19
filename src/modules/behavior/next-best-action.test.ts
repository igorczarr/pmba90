import { describe, expect, it } from 'vitest';
import {
  type SkillCandidateInput,
  buildNextBestAction,
} from './next-best-action';

function makeCandidate(
  overrides: Partial<SkillCandidateInput> & {
    skillId: string;
    skillCode: string;
    subjectId: string;
    subjectName: string;
  }
): SkillCandidateInput {
  return {
    skillName: overrides.skillCode,
    expectedQuestionsInExam: 8,
    unseenAvailable: 15,
    unseenReliableTotal: 10,
    reliableAccuracy: 0.7,
    recentRecurrenceRate: 0.1,
    chutesCount: 0,
    isDueForReview: false,
    overdueDays: 0,
    lapses: 0,
    masteryStatus: 'em_desenvolvimento',
    ...overrides,
  };
}

describe('Next Best Action engine', () => {
  it('prioriza revisão FSRS vencida e diversifica disciplinas no plano de 20 min', () => {
    const candidates: SkillCandidateInput[] = [
      makeCandidate({
        skillId: 's1',
        skillCode: 'PORT-INT-01',
        subjectId: 'port',
        subjectName: 'Língua Portuguesa',
        expectedQuestionsInExam: 16,
        isDueForReview: true,
        overdueDays: 3,
      }),
      makeCandidate({
        skillId: 's2',
        skillCode: 'PORT-REG-01',
        subjectId: 'port',
        subjectName: 'Língua Portuguesa',
        expectedQuestionsInExam: 16,
        isDueForReview: true,
        overdueDays: 2,
      }),
      makeCandidate({
        skillId: 's3',
        skillCode: 'MAT-PORC-01',
        subjectId: 'mat',
        subjectName: 'Matemática',
        expectedQuestionsInExam: 8,
        reliableAccuracy: 0.4,
        masteryStatus: 'prioridade_alta',
      }),
      makeCandidate({
        skillId: 's4',
        skillCode: 'DCON-SEG-01',
        subjectId: 'dcon',
        subjectName: 'Direito Constitucional',
        expectedQuestionsInExam: 6,
        unseenReliableTotal: 0,
        reliableAccuracy: null,
        masteryStatus: 'amostra_insuficiente',
      }),
      makeCandidate({
        skillId: 's5',
        skillCode: 'HIST-BA-01',
        subjectId: 'hist',
        subjectName: 'História do Brasil',
        expectedQuestionsInExam: 7,
        unseenReliableTotal: 0,
        reliableAccuracy: null,
        masteryStatus: 'amostra_insuficiente',
      }),
    ];

    const plan = buildNextBestAction(candidates, 20);
    expect(plan.durationMinutes).toBe(20);
    expect(plan.blocks).toHaveLength(3);
    // Diversidade: 3 disciplinas distintas
    expect(new Set(plan.blocks.map((b) => b.subjectId)).size).toBe(3);
    expect(plan.blocks[0]?.skillCode).toBe('PORT-INT-01');
    expect(plan.rationale.length).toBeGreaterThan(20);
    expect(plan.alternative.blocks.length).toBeGreaterThan(0);
    expect(plan.alternative.blocks[0]?.skillCode).not.toBe('PORT-INT-01');
  });

  it('retorna bloco misto seguro quando não há candidatos específicos', () => {
    const plan = buildNextBestAction([], 5);
    expect(plan.durationMinutes).toBe(5);
    expect(plan.blocks).toHaveLength(1);
    expect(plan.blocks[0]?.kind).toBe('mixed');
  });
});
