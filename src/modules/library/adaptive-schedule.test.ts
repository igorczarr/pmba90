import { describe, expect, it } from 'vitest';
import type { ScoredSkillCandidate } from '@/modules/behavior/next-best-action';
import {
  allocateDailyStudyMinutes,
  buildAdaptiveDailySchedule,
  computeUnitValidationStatus,
  type StudyUnitScheduleInput,
} from './adaptive-schedule';

function makeUnit(overrides: Partial<StudyUnitScheduleInput>): StudyUnitScheduleInput {
  return {
    id: 'u-1',
    code: 'UNIT-PORT-01',
    slug: 'port-int-01',
    title: 'Interpretação de Texto',
    subjectId: 's-port',
    subjectName: 'Língua Portuguesa',
    skillId: 'sk-1',
    skillCode: 'PORT-INT-01',
    curriculumScope: 'nucleo_comum_regional',
    priority: 'high',
    estimatedMinutes: 35,
    displayOrder: 1,
    validationStatus: 'not_started',
    lessonReadAt: null,
    noteCompletedAt: null,
    lastInteractedAt: null,
    recentErrorCount: 0,
    ...overrides,
  };
}

function makeCandidate(overrides: Partial<ScoredSkillCandidate>): ScoredSkillCandidate {
  return {
    skillId: 'sk-1',
    skillCode: 'PORT-INT-01',
    skillName: 'Interpretação',
    subjectId: 's-port',
    subjectName: 'Língua Portuguesa',
    expectedQuestionsInExam: 15,
    unseenAvailable: 40,
    unseenReliableTotal: 0,
    reliableAccuracy: null,
    recentRecurrenceRate: 0,
    chutesCount: 0,
    isDueForReview: false,
    overdueDays: 0,
    lapses: 0,
    masteryStatus: 'amostra_insuficiente',
    score: 0.5,
    breakdown: { U: 0, I: 1, D: 0.35, G: 0.65, N: 1, T: 0.5 },
    primaryKind: 'novel_explore',
    primaryReason: 'Diagnóstico inicial',
    ...overrides,
  };
}

describe('adaptive-schedule', () => {
  it('never marks a unit validated from video watching alone', () => {
    const status = computeUnitValidationStatus({
      lessonReadAt: new Date(),
      videoWatchedSeconds: 3600,
      noteWordCount: 0,
      activeRecallFilledCount: 0,
      minUnseenQuestions: 5,
      minReliableAccuracy: 0.75,
      requiresNote: true,
      skillUnseenReliableTotal: 10,
      skillReliableAccuracy: 0.9,
      skillMasteryStatus: 'em_desenvolvimento',
    });
    expect(status).toBe('in_progress');
  });

  it('marks unit validated only with note AND reliable unseen accuracy', () => {
    const status = computeUnitValidationStatus({
      lessonReadAt: new Date(),
      videoWatchedSeconds: 0,
      noteWordCount: 45,
      activeRecallFilledCount: 1,
      minUnseenQuestions: 5,
      minReliableAccuracy: 0.75,
      requiresNote: true,
      skillUnseenReliableTotal: 6,
      skillReliableAccuracy: 0.83,
      skillMasteryStatus: 'em_desenvolvimento',
    });
    expect(status).toBe('validated');
  });

  it('re-prioritizes a previously read unit when linked skill has FSRS review due or errors', () => {
    const uFresh = makeUnit({
      id: 'u-fresh',
      code: 'UNIT-GEO-01',
      slug: 'geo-01',
      subjectId: 's-geo',
      subjectName: 'Geografia',
      skillId: 'sk-geo',
      priority: 'medium',
    });
    const uRelapse = makeUnit({
      id: 'u-relapse',
      code: 'UNIT-DPM-01',
      slug: 'dpm-01',
      subjectId: 's-dpm',
      subjectName: 'Direito Penal Militar',
      skillId: 'sk-dpm',
      curriculumScope: 'especifico_pmba',
      lessonReadAt: new Date(),
      validationStatus: 'studied',
      recentErrorCount: 3,
    });

    const plan = buildAdaptiveDailySchedule({
      units: [uFresh, uRelapse],
      skillCandidates: [
        makeCandidate({ skillId: 'sk-geo', subjectId: 's-geo', score: 0.45 }),
        makeCandidate({
          skillId: 'sk-dpm',
          subjectId: 's-dpm',
          score: 0.72,
          isDueForReview: true,
          reliableAccuracy: 0.5,
        }),
      ],
      dailyMinutesTarget: 60,
    });

    expect(plan.primaryUnit?.id).toBe('u-relapse');
    expect(plan.alternativeUnit?.id).toBe('u-fresh');
  });

  it('allocates daily target minutes across all 4 blocks cleanly', () => {
    const alloc = allocateDailyStudyMinutes(60);
    expect(
      alloc.readingMinutes +
        alloc.videoMinutes +
        alloc.summaryMinutes +
        alloc.questionsMinutes
    ).toBe(60);
    expect(alloc.questionsTarget).toBeGreaterThanOrEqual(5);
  });
});
