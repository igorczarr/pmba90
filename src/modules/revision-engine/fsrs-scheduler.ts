import {
  DefaultScheduler,
  type DefaultSchedulerCard,
  type DefaultSchedulerCardInput,
  type Grade,
  Rating,
  State,
} from 'ts-fsrs';

export type FsrsStateName = 'new' | 'learning' | 'review' | 'relearning';

export interface StoredSkillReviewState {
  skillId: string;
  fsrsState: FsrsStateName;
  stability: number;
  difficulty: number;
  learningStep: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  dueAt: Date;
  lastReviewAt: Date | null;
}

export interface MapOutcomeInput {
  isCorrect: boolean;
  confidenceLevel: number;
  durationSeconds: number;
  expectedSeconds: number;
}

export interface ScheduleReviewResult {
  rating: Grade;
  nextState: StoredSkillReviewState;
  previousStability: number;
  previousDueAt: Date;
}

let cachedSchedulerPromise: Promise<DefaultScheduler<'FSRS-6'>> | null = null;

function getScheduler(): Promise<DefaultScheduler<'FSRS-6'>> {
  if (!cachedSchedulerPromise) {
    cachedSchedulerPromise = DefaultScheduler({
      version: 'FSRS-6',
      desiredRetention: 0.9,
      enableFuzz: false,
      clearStatsOnForget: false,
    });
  }
  return cachedSchedulerPromise;
}

const STATE_NAME_TO_ENUM: Record<FsrsStateName, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

const STATE_NAME_TO_SCHEDULE_STATUS: Record<
  FsrsStateName,
  'new' | 'learning' | 'review'
> = {
  new: 'new',
  learning: 'learning',
  review: 'review',
  relearning: 'learning',
};

function enumToStateName(state: State): FsrsStateName {
  switch (state) {
    case State.New:
      return 'new';
    case State.Learning:
      return 'learning';
    case State.Review:
      return 'review';
    case State.Relearning:
      return 'relearning';
  }
}

export function mapOutcomeToFsrsRating(input: MapOutcomeInput): Grade {
  if (!input.isCorrect || input.confidenceLevel <= 1) {
    return Rating.Again;
  }
  if (input.confidenceLevel === 2) {
    return Rating.Hard;
  }
  if (
    input.confidenceLevel >= 4 &&
    (input.expectedSeconds <= 0 ||
      input.durationSeconds <= input.expectedSeconds * 1.5)
  ) {
    return Rating.Easy;
  }
  return Rating.Good;
}

export async function scheduleNextSkillReview(
  current: StoredSkillReviewState | null,
  skillId: string,
  rating: Grade,
  now: Date = new Date()
): Promise<ScheduleReviewResult> {
  const scheduler = await getScheduler();

  let cardInput: DefaultSchedulerCardInput<'FSRS-6'>;
  let previousStability = 0;
  let previousDueAt = now;

  if (!current) {
    const empty = scheduler.newCard({ now, cardId: skillId });
    cardInput = empty;
  } else {
    previousStability = current.stability;
    previousDueAt = current.dueAt;
    cardInput = {
      cardId: skillId,
      state: STATE_NAME_TO_ENUM[current.fsrsState],
      scheduleStatus: STATE_NAME_TO_SCHEDULE_STATUS[current.fsrsState],
      stability: current.stability,
      difficulty: current.difficulty,
      learningStep: current.learningStep,
      scheduledDays: current.scheduledDays,
      reps: current.reps,
      lapses: current.lapses,
      dueAt: current.dueAt,
      lastReviewAt: current.lastReviewAt,
    };
  }

  const outcome = scheduler.review({
    card: cardInput,
    grade: rating,
    now,
  });

  const nextCard: DefaultSchedulerCard<'FSRS-6'> = outcome.card;
  const elapsedDays = current?.lastReviewAt
    ? Math.max(0, Math.round(scheduler.chrono.difference(current.lastReviewAt, now)))
    : 0;

  return {
    rating,
    previousStability,
    previousDueAt,
    nextState: {
      skillId,
      fsrsState: enumToStateName(nextCard.state),
      stability: Number(nextCard.stability.toFixed(4)),
      difficulty: Number(nextCard.difficulty.toFixed(4)),
      learningStep: nextCard.learningStep,
      elapsedDays,
      scheduledDays: nextCard.scheduledDays,
      reps: nextCard.reps,
      lapses: nextCard.lapses,
      dueAt: nextCard.dueAt,
      lastReviewAt: nextCard.lastReviewAt ?? now,
    },
  };
}
