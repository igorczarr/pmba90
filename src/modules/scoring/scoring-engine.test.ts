import { describe, expect, it } from 'vitest';
import {
  type ScoreableExamItem,
  type ScoreableResponse,
  type ScoringRulesetInput,
  gradeResponse,
  scoreExamination,
} from './scoring-engine';

const BASE_RULESET: ScoringRulesetInput = {
  pointsPerGeneral: 1.25,
  pointsPerSpecific: 1.25,
  wrongAnswerPenalty: 0,
  blankAnswerPenalty: 0,
  annulledPolicy: 'award_all',
  minPassingScore: 60,
};

describe('scoring-engine', () => {
  it('pontua resposta correta, incorreta, em branco e anulada com award_all', () => {
    expect(
      gradeResponse('B', { id: 'k1', status: 'definitive', correctLetter: 'B' })
        .isCorrect
    ).toBe(true);

    expect(
      gradeResponse('A', { id: 'k1', status: 'definitive', correctLetter: 'B' })
        .isCorrect
    ).toBe(false);

    expect(
      gradeResponse(null, { id: 'k1', status: 'definitive', correctLetter: 'B' })
        .isBlank
    ).toBe(true);

    const annulled = gradeResponse('D', {
      id: 'k2',
      status: 'annulled_award_all',
      correctLetter: null,
    });
    expect(annulled.isCorrect).toBe(true);
    expect(annulled.isAnnulledAwardAll).toBe(true);
  });

  it('separa inéditas confiáveis, chutes E9 e repetidas no scoreExamination', () => {
    const items: ScoreableExamItem[] = [
      {
        questionId: 'q1',
        questionVersionId: 'qv1',
        subjectId: 's1',
        subjectName: 'Português',
        area: 'general',
        answerKey: { id: 'k1', status: 'definitive', correctLetter: 'B' },
      },
      {
        questionId: 'q2',
        questionVersionId: 'qv2',
        subjectId: 's1',
        subjectName: 'Português',
        area: 'general',
        answerKey: { id: 'k2', status: 'definitive', correctLetter: 'C' },
      },
      {
        questionId: 'q3',
        questionVersionId: 'qv3',
        subjectId: 's2',
        subjectName: 'Direito Penal',
        area: 'specific',
        answerKey: { id: 'k3', status: 'annulled_award_all', correctLetter: null },
      },
      {
        questionId: 'q4',
        questionVersionId: 'qv4',
        subjectId: 's2',
        subjectName: 'Direito Penal',
        area: 'specific',
        answerKey: { id: 'k4', status: 'definitive', correctLetter: 'A' },
      },
    ];

    const responses: ScoreableResponse[] = [
      // Inédita + confiança 4 (confiável)
      { questionVersionId: 'qv1', selectedLetter: 'B', isFirstSeen: true, confidenceLevel: 4 },
      // Inédita + confiança 1 (acerto por chute!)
      { questionVersionId: 'qv2', selectedLetter: 'C', isFirstSeen: true, confidenceLevel: 1 },
      // Repetida + anulada award_all
      { questionVersionId: 'qv3', selectedLetter: 'E', isFirstSeen: false, confidenceLevel: 3 },
      // Em branco (sem resposta)
    ];

    const snapshot = scoreExamination(items, responses, BASE_RULESET);
    expect(snapshot.simulatedScore).toBe(3.75); // 3 * 1.25
    expect(snapshot.maxPossibleScore).toBe(5); // 4 * 1.25
    expect(snapshot.blankCount).toBe(1);
    expect(snapshot.annulledAwardedCount).toBe(1);
    expect(snapshot.chutesCount).toBe(1);
    expect(snapshot.unseenTotal).toBe(2);
    expect(snapshot.unseenReliableTotal).toBe(1);
    expect(snapshot.unseenReliableCorrect).toBe(1);
    expect(snapshot.repeatedTotal).toBe(1);
  });
});
