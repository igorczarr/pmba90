import type { AttemptResultSnapshot } from '@/db/schema';

export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export type AnswerKeyStatus =
  | 'preliminary'
  | 'definitive'
  | 'rectified'
  | 'annulled_award_all'
  | 'annulled_removed';

export interface AnswerKeyInput {
  id: string;
  status: AnswerKeyStatus;
  correctLetter: OptionLetter | null;
}

export interface GradeOutcome {
  isCorrect: boolean;
  isAnnulledAwardAll: boolean;
  isAnnulledRemoved: boolean;
  isBlank: boolean;
}

export interface ScoringRulesetInput {
  pointsPerGeneral: number;
  pointsPerSpecific: number;
  wrongAnswerPenalty: number;
  blankAnswerPenalty: number;
  annulledPolicy: 'award_all' | 'exclude';
  minPassingScore: number;
}

export interface ScoreableExamItem {
  questionId: string;
  questionVersionId: string;
  subjectId: string;
  subjectName: string;
  area: 'general' | 'specific';
  answerKey: AnswerKeyInput;
}

export interface ScoreableResponse {
  questionVersionId: string;
  selectedLetter: OptionLetter | null;
  isFirstSeen: boolean;
  confidenceLevel: number;
}

export function gradeResponse(
  selectedLetter: OptionLetter | null,
  answerKey: AnswerKeyInput
): GradeOutcome {
  if (answerKey.status === 'annulled_award_all') {
    return {
      isCorrect: true,
      isAnnulledAwardAll: true,
      isAnnulledRemoved: false,
      isBlank: selectedLetter === null,
    };
  }

  if (answerKey.status === 'annulled_removed') {
    return {
      isCorrect: false,
      isAnnulledAwardAll: false,
      isAnnulledRemoved: true,
      isBlank: selectedLetter === null,
    };
  }

  if (!selectedLetter) {
    return {
      isCorrect: false,
      isAnnulledAwardAll: false,
      isAnnulledRemoved: false,
      isBlank: true,
    };
  }

  return {
    isCorrect:
      answerKey.correctLetter !== null &&
      selectedLetter === answerKey.correctLetter,
    isAnnulledAwardAll: false,
    isAnnulledRemoved: false,
    isBlank: false,
  };
}

export function scoreExamination(
  items: ScoreableExamItem[],
  responses: ScoreableResponse[],
  ruleset: ScoringRulesetInput,
  computedAt: Date = new Date()
): AttemptResultSnapshot {
  const responseByVersion = new Map(
    responses.map((r) => [r.questionVersionId, r])
  );

  let simulatedScore = 0;
  let maxPossibleScore = 0;
  let answeredCount = 0;
  let blankCount = 0;
  let correctCount = 0;
  let unseenTotal = 0;
  let unseenCorrect = 0;
  let unseenReliableTotal = 0;
  let unseenReliableCorrect = 0;
  let repeatedTotal = 0;
  let repeatedCorrect = 0;
  let chutesCount = 0;
  let annulledAwardedCount = 0;

  const subjectMap = new Map<
    string,
    {
      subjectId: string;
      subjectName: string;
      area: 'general' | 'specific';
      total: number;
      correct: number;
      score: number;
    }
  >();

  for (const item of items) {
    const resp = responseByVersion.get(item.questionVersionId);
    const selectedLetter = resp?.selectedLetter ?? null;
    const outcome = gradeResponse(selectedLetter, item.answerKey);

    if (outcome.isAnnulledRemoved && ruleset.annulledPolicy === 'exclude') {
      continue;
    }

    const basePoints =
      item.area === 'general'
        ? ruleset.pointsPerGeneral
        : ruleset.pointsPerSpecific;
    maxPossibleScore += basePoints;

    let itemScore = 0;
    if (outcome.isAnnulledAwardAll) {
      annulledAwardedCount += 1;
      itemScore = basePoints;
      correctCount += 1;
    } else if (outcome.isBlank) {
      blankCount += 1;
      itemScore = -ruleset.blankAnswerPenalty;
    } else {
      answeredCount += 1;
      if (outcome.isCorrect) {
        correctCount += 1;
        itemScore = basePoints;
      } else {
        itemScore = -ruleset.wrongAnswerPenalty;
      }
    }

    simulatedScore += itemScore;

    if (resp && !outcome.isBlank) {
      const isChute = resp.confidenceLevel <= 1;
      if (outcome.isCorrect && isChute) {
        chutesCount += 1;
      }

      if (resp.isFirstSeen) {
        unseenTotal += 1;
        if (outcome.isCorrect) unseenCorrect += 1;
        if (!isChute) {
          unseenReliableTotal += 1;
          if (outcome.isCorrect) unseenReliableCorrect += 1;
        }
      } else {
        repeatedTotal += 1;
        if (outcome.isCorrect) repeatedCorrect += 1;
      }
    }

    const currentSubject = subjectMap.get(item.subjectId) ?? {
      subjectId: item.subjectId,
      subjectName: item.subjectName,
      area: item.area,
      total: 0,
      correct: 0,
      score: 0,
    };

    currentSubject.total += 1;
    if (outcome.isCorrect) currentSubject.correct += 1;
    currentSubject.score = Number((currentSubject.score + itemScore).toFixed(2));
    subjectMap.set(item.subjectId, currentSubject);
  }

  const roundedScore = Number(simulatedScore.toFixed(2));
  const roundedMax = Number(maxPossibleScore.toFixed(2));

  return {
    simulatedScore: roundedScore,
    maxPossibleScore: roundedMax,
    passedMinimumScore: roundedScore >= ruleset.minPassingScore,
    totalQuestions: items.length,
    answeredCount,
    blankCount,
    correctCount,
    unseenTotal,
    unseenCorrect,
    unseenReliableTotal,
    unseenReliableCorrect,
    repeatedTotal,
    repeatedCorrect,
    chutesCount,
    annulledAwardedCount,
    bySubject: Array.from(subjectMap.values()),
    computedAt: computedAt.toISOString(),
  };
}
