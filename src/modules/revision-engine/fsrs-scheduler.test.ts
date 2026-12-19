import { describe, expect, it } from 'vitest';
import { Rating } from 'ts-fsrs';
import {
  mapOutcomeToFsrsRating,
  scheduleNextSkillReview,
} from './fsrs-scheduler';

describe('fsrs-scheduler', () => {
  it('mapeia resultado e confiança corretamente para FSRS Rating', () => {
    expect(
      mapOutcomeToFsrsRating({
        isCorrect: true,
        confidenceLevel: 1,
        durationSeconds: 50,
        expectedSeconds: 120,
      })
    ).toBe(Rating.Again);

    expect(
      mapOutcomeToFsrsRating({
        isCorrect: true,
        confidenceLevel: 2,
        durationSeconds: 50,
        expectedSeconds: 120,
      })
    ).toBe(Rating.Hard);

    expect(
      mapOutcomeToFsrsRating({
        isCorrect: true,
        confidenceLevel: 4,
        durationSeconds: 90,
        expectedSeconds: 120,
      })
    ).toBe(Rating.Easy);

    expect(
      mapOutcomeToFsrsRating({
        isCorrect: false,
        confidenceLevel: 4,
        durationSeconds: 90,
        expectedSeconds: 120,
      })
    ).toBe(Rating.Again);
  });

  it('avança estabilidade e dueAt em revisões sucessivas com Rating.Good/Easy', async () => {
    const t0 = new Date('2026-12-15T12:00:00.000Z');
    const step1 = await scheduleNextSkillReview(null, 'skill-1', Rating.Easy, t0);
    expect(step1.nextState.reps).toBe(1);
    expect(step1.nextState.dueAt.getTime()).toBeGreaterThan(t0.getTime());

    const step2 = await scheduleNextSkillReview(
      step1.nextState,
      'skill-1',
      Rating.Good,
      step1.nextState.dueAt
    );
    expect(step2.nextState.reps).toBe(2);
    expect(step2.nextState.stability).toBeGreaterThanOrEqual(
      step1.nextState.stability
    );
  });
});
