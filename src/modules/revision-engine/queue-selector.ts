export interface CandidateQuestion {
  questionId: string;
  questionVersionId: string;
  stem: string;
  subjectName: string;
  originType: 'official' | 'licensed' | 'user_archive' | 'ai_generated';
  boardName: string | null;
}

export interface UserQuestionHistory {
  questionId: string;
  lastAnsweredAt: Date;
  lastWasCorrect: boolean;
  lastWasChute: boolean;
}

export interface SelectedReviewQuestion {
  question: CandidateQuestion;
  isUnseen: boolean;
  isFallbackRepeated: boolean;
  notice: string | null;
}

/**
 * Seleciona a melhor questão para revisar uma habilidade:
 * 1) Prioriza estritamente questão INÉDITA (nunca respondida pelo usuário).
 * 2) Só recorre a questão já vista (mais antiga dentre erradas/chutes E9) se o estoque inédito zerar.
 */
export function selectReviewQuestionForSkill(
  candidates: CandidateQuestion[],
  history: UserQuestionHistory[]
): SelectedReviewQuestion | null {
  if (candidates.length === 0) return null;

  const historyByQuestion = new Map(history.map((h) => [h.questionId, h]));

  const unseen = candidates.find((c) => !historyByQuestion.has(c.questionId));
  if (unseen) {
    return {
      question: unseen,
      isUnseen: true,
      isFallbackRepeated: false,
      notice: null,
    };
  }

  const rankedSeen = candidates
    .map((candidate) => ({
      candidate,
      hist: historyByQuestion.get(candidate.questionId)!,
    }))
    .sort((a, b) => {
      const aProblem = !a.hist.lastWasCorrect || a.hist.lastWasChute ? 0 : 1;
      const bProblem = !b.hist.lastWasCorrect || b.hist.lastWasChute ? 0 : 1;
      if (aProblem !== bProblem) return aProblem - bProblem;
      return a.hist.lastAnsweredAt.getTime() - b.hist.lastAnsweredAt.getTime();
    });

  const chosen = rankedSeen[0];
  if (!chosen) return null;

  return {
    question: chosen.candidate,
    isUnseen: false,
    isFallbackRepeated: true,
    notice:
      'Estoque inédito desta habilidade esgotado — revisão com questão já vista (não soma na precisão inédita).',
  };
}
