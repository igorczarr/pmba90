import { and, asc, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import type { Database } from '@/db';
import {
  type ActiveRecallPrompt,
  type DailyPlanQueueItem,
  type DailyTimeAllocation,
  type ExamDivergence,
  type MasteryCriteria,
  type ProgressiveExercise,
  type StudyConcept,
  type StudyExample,
  type StudyRuleException,
  type StudySourceRef,
  type StudyTrap,
  attemptResponses,
  dailyStudyPlans,
  knowledgeSources,
  monitoredChannels,
  questionSkillMap,
  questions,
  repertoireCards,
  skills,
  studyUnits,
  subjects,
  userStudyAnnotations,
  userStudyNotes,
  userStudyProgress,
  userVideoProgress,
  videoLessons,
} from '@/db/schema';
import {
  getSkillCandidatesForNba,
  loadCoreBehaviorState,
} from '@/modules/behavior/behavior-service';
import { scoreSkillCandidates } from '@/modules/behavior/next-best-action';
import { toBahiaDateKey } from '@/modules/behavior/streak';
import {
  type StudyUnitScheduleInput,
  type UnitProgressStatus,
  buildAdaptiveDailySchedule,
  computeUnitValidationStatus,
} from './adaptive-schedule';

export interface VideoLessonDTO {
  id: string;
  slug: string;
  subjectId: string;
  subjectName: string;
  skillId: string | null;
  studyUnitId: string | null;
  title: string;
  lessonType: 'teorica' | 'resolucao' | 'revisao' | 'atualizacao' | 'pesquisa_curada';
  instructor: string;
  channelName: string;
  videoUrl: string;
  youtubeVideoId: string | null;
  provider: string;
  priority: 'high' | 'medium' | 'low';
  requiresLegalCheck: boolean;
  prerequisites: string[];
  associatedMaterial: string | null;
  durationSeconds: number | null;
  notes: string | null;
  watchedSeconds: number;
  completed: boolean;
}

export interface StudyAnnotationDTO {
  id: string;
  studyUnitId: string;
  blockId: string;
  kind: 'highlight' | 'underline' | 'pin' | 'comment';
  color: 'amber' | 'olive' | 'crimson';
  startOffset: number;
  endOffset: number;
  selectedText: string;
  commentText: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudyNoteDTO {
  id: string;
  title: string;
  summaryMarkdown: string;
  activeRecallAnswers: Record<string, string>;
  keyTakeaways: string[];
  wordCount: number;
  updatedAt: string;
}

export interface StudyUnitFullDTO {
  id: string;
  code: string;
  slug: string;
  subjectId: string;
  subjectSlug: string;
  subjectName: string;
  skillId: string | null;
  skillCode: string | null;
  skillName: string | null;
  title: string;
  contentArea: string;
  subcontent: string;
  curriculumScope:
    | 'especifico_pmba'
    | 'nucleo_comum_regional'
    | 'complementar'
    | 'atualidades'
    | 'repertorio_redacao'
    | 'formacao_profissional';
  priority: 'high' | 'medium' | 'low';
  estimatedMinutes: number;
  prerequisites: string[];
  sourceRefs: StudySourceRef[];
  lessonMarkdown: string;
  concepts: StudyConcept[];
  rulesAndExceptions: StudyRuleException[];
  examples: StudyExample[];
  commonTraps: StudyTrap[];
  summarySchema: string;
  activeRecallPrompts: ActiveRecallPrompt[];
  progressiveExercises: ProgressiveExercise[];
  masteryCriteria: MasteryCriteria;
  examDivergences: ExamDivergence[];
  licenseNote: string;
  batchTag: string;
  progress: {
    status: UnitProgressStatus;
    lessonReadAt: string | null;
    lessonReadingSeconds: number;
    videoWatchedSeconds: number;
    videoCompletedAt: string | null;
    noteCompletedAt: string | null;
    questionsValidatedAt: string | null;
  };
  note: StudyNoteDTO | null;
  annotations: StudyAnnotationDTO[];
  videos: VideoLessonDTO[];
  skillStats: {
    unseenAvailable: number;
    unseenReliableTotal: number;
    reliableAccuracy: number | null;
    masteryStatus: string | null;
  };
}

export interface TodayStudyPlanDTO {
  planDate: string;
  dailyMinutesTarget: number;
  rationale: string;
  timeAllocation: DailyTimeAllocation;
  primaryUnit: StudyUnitFullDTO | null;
  alternativeUnit: {
    id: string;
    code: string;
    slug: string;
    title: string;
    subjectName: string;
    estimatedMinutes: number;
  } | null;
  upcomingQueue: DailyPlanQueueItem[];
  librarySummary: {
    totalUnits: number;
    validatedCount: number;
    studiedCount: number;
    inProgressCount: number;
    totalNotesWords: number;
    totalVideoMinutesWatched: number;
  };
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function countFilledRecallAnswers(
  answers: Record<string, string> | null | undefined
): number {
  if (!answers) return 0;
  return Object.values(answers).filter((v) => typeof v === 'string' && v.trim().length >= 8)
    .length;
}

async function loadLibraryContext(db: Database, userId: string, now = new Date()) {
  const state = await loadCoreBehaviorState(db, userId, now);
  const candidates = await getSkillCandidatesForNba(db, userId, state, now);
  const scoredCandidates = scoreSkillCandidates(
    candidates,
    state.profile.dailyMinutesTarget
  );

  const unitRows = await db
    .select({
      unit: studyUnits,
      subjectName: subjects.name,
      subjectSlug: subjects.slug,
      skillCode: skills.code,
      skillName: skills.name,
    })
    .from(studyUnits)
    .innerJoin(subjects, eq(studyUnits.subjectId, subjects.id))
    .leftJoin(skills, eq(studyUnits.skillId, skills.id))
    .where(eq(studyUnits.status, 'published'))
    .orderBy(asc(studyUnits.displayOrder));

  const unitIds = unitRows.map((r) => r.unit.id);

  const [progressRows, noteRows, annotationRows, videoRows, videoProgRows, recentErrorRows] =
    await Promise.all([
      unitIds.length
        ? db
            .select()
            .from(userStudyProgress)
            .where(
              and(
                eq(userStudyProgress.userId, userId),
                inArray(userStudyProgress.studyUnitId, unitIds)
              )
            )
        : Promise.resolve([]),
      unitIds.length
        ? db
            .select()
            .from(userStudyNotes)
            .where(
              and(
                eq(userStudyNotes.userId, userId),
                inArray(userStudyNotes.studyUnitId, unitIds)
              )
            )
        : Promise.resolve([]),
      unitIds.length
        ? db
            .select()
            .from(userStudyAnnotations)
            .where(
              and(
                eq(userStudyAnnotations.userId, userId),
                inArray(userStudyAnnotations.studyUnitId, unitIds)
              )
            )
            .orderBy(asc(userStudyAnnotations.createdAt))
        : Promise.resolve([]),
      db
        .select({
          video: videoLessons,
          subjectName: subjects.name,
        })
        .from(videoLessons)
        .innerJoin(subjects, eq(videoLessons.subjectId, subjects.id))
        .orderBy(asc(videoLessons.displayOrder)),
      db
        .select()
        .from(userVideoProgress)
        .where(eq(userVideoProgress.userId, userId)),
      db
        .select({
          skillId: questionSkillMap.skillId,
          errors: sql<number>`count(*)::int`,
        })
        .from(attemptResponses)
        .innerJoin(
          questionSkillMap,
          eq(attemptResponses.questionId, questionSkillMap.questionId)
        )
        .where(
          and(
            eq(attemptResponses.userId, userId),
            eq(attemptResponses.isCorrect, false),
            eq(questionSkillMap.isPrimary, true),
            gte(
              attemptResponses.answeredAt,
              new Date(now.getTime() - 14 * 86400000)
            )
          )
        )
        .groupBy(questionSkillMap.skillId),
    ]);

  const progressMap = new Map(progressRows.map((p) => [p.studyUnitId, p]));
  const noteMap = new Map(noteRows.map((n) => [n.studyUnitId, n]));
  const annotationsByUnit = new Map<string, StudyAnnotationDTO[]>();
  for (const a of annotationRows) {
    const list = annotationsByUnit.get(a.studyUnitId) ?? [];
    list.push({
      id: a.id,
      studyUnitId: a.studyUnitId,
      blockId: a.blockId,
      kind: a.kind,
      color: a.color,
      startOffset: a.startOffset,
      endOffset: a.endOffset,
      selectedText: a.selectedText,
      commentText: a.commentText,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    });
    annotationsByUnit.set(a.studyUnitId, list);
  }
  const videoProgMap = new Map(videoProgRows.map((vp) => [vp.videoLessonId, vp]));
  const errorMap = new Map(recentErrorRows.map((r) => [r.skillId, r.errors]));
  const diagMap = new Map(state.skillDiagnostics.map((d) => [d.skillId, d]));

  const videosByUnit = new Map<string, VideoLessonDTO[]>();
  for (const row of videoRows) {
    const vp = videoProgMap.get(row.video.id);
    const dto: VideoLessonDTO = {
      id: row.video.id,
      slug: row.video.slug,
      subjectId: row.video.subjectId,
      subjectName: row.subjectName,
      skillId: row.video.skillId,
      studyUnitId: row.video.studyUnitId,
      title: row.video.title,
      lessonType: row.video.lessonType,
      instructor: row.video.instructor,
      channelName: row.video.channelName,
      videoUrl: row.video.videoUrl,
      youtubeVideoId: row.video.youtubeVideoId,
      provider: row.video.provider,
      priority: row.video.priority,
      requiresLegalCheck: row.video.requiresLegalCheck,
      prerequisites: row.video.prerequisites,
      associatedMaterial: row.video.associatedMaterial,
      durationSeconds: row.video.durationSeconds,
      notes: row.video.notes,
      watchedSeconds: vp?.watchedSeconds ?? 0,
      completed: vp?.completed ?? false,
    };
    if (row.video.studyUnitId) {
      const list = videosByUnit.get(row.video.studyUnitId) ?? [];
      list.push(dto);
      videosByUnit.set(row.video.studyUnitId, list);
    }
  }

  const scheduleInputs: StudyUnitScheduleInput[] = unitRows.map((row) => {
    const p = progressMap.get(row.unit.id);
    const n = noteMap.get(row.unit.id);
    const diag = row.unit.skillId ? diagMap.get(row.unit.skillId) : undefined;
    const status = computeUnitValidationStatus({
      lessonReadAt: p?.lessonReadAt ?? null,
      videoWatchedSeconds: p?.videoWatchedSeconds ?? 0,
      noteWordCount: n?.wordCount ?? 0,
      activeRecallFilledCount: countFilledRecallAnswers(n?.activeRecallAnswers),
      minUnseenQuestions: row.unit.masteryCriteria.minUnseenQuestions,
      minReliableAccuracy: row.unit.masteryCriteria.minReliableAccuracy,
      requiresNote: row.unit.masteryCriteria.requiresNote,
      skillUnseenReliableTotal: diag?.mastery.sampleProgress.current ?? 0,
      skillReliableAccuracy: diag?.mastery.reliableAccuracy ?? null,
      skillMasteryStatus: diag?.mastery.status ?? null,
    });
    return {
      id: row.unit.id,
      code: row.unit.code,
      slug: row.unit.slug,
      title: row.unit.title,
      subjectId: row.unit.subjectId,
      subjectName: row.subjectName,
      skillId: row.unit.skillId,
      skillCode: row.skillCode,
      curriculumScope: row.unit.curriculumScope,
      priority: row.unit.priority,
      estimatedMinutes: row.unit.estimatedMinutes,
      displayOrder: row.unit.displayOrder,
      validationStatus: status,
      lessonReadAt: p?.lessonReadAt ?? null,
      noteCompletedAt: p?.noteCompletedAt ?? null,
      lastInteractedAt: p?.lastInteractedAt ?? null,
      recentErrorCount: row.unit.skillId ? (errorMap.get(row.unit.skillId) ?? 0) : 0,
    };
  });

  return {
    now,
    state,
    scoredCandidates,
    unitRows,
    progressMap,
    noteMap,
    annotationsByUnit,
    videosByUnit,
    diagMap,
    scheduleInputs,
    videoRows,
    videoProgMap,
  };
}

function buildFullUnitDTO(
  ctx: Awaited<ReturnType<typeof loadLibraryContext>>,
  unitId: string
): StudyUnitFullDTO | null {
  const row = ctx.unitRows.find((r) => r.unit.id === unitId);
  if (!row) return null;
  const sched = ctx.scheduleInputs.find((s) => s.id === unitId);
  const p = ctx.progressMap.get(unitId);
  const n = ctx.noteMap.get(unitId);
  const diag = row.unit.skillId ? ctx.diagMap.get(row.unit.skillId) : undefined;

  return {
    id: row.unit.id,
    code: row.unit.code,
    slug: row.unit.slug,
    subjectId: row.unit.subjectId,
    subjectSlug: row.subjectSlug,
    subjectName: row.subjectName,
    skillId: row.unit.skillId,
    skillCode: row.skillCode,
    skillName: row.skillName,
    title: row.unit.title,
    contentArea: row.unit.contentArea,
    subcontent: row.unit.subcontent,
    curriculumScope: row.unit.curriculumScope,
    priority: row.unit.priority,
    estimatedMinutes: row.unit.estimatedMinutes,
    prerequisites: row.unit.prerequisites,
    sourceRefs: row.unit.sourceRefs,
    lessonMarkdown: row.unit.lessonMarkdown,
    concepts: row.unit.concepts,
    rulesAndExceptions: row.unit.rulesAndExceptions,
    examples: row.unit.examples,
    commonTraps: row.unit.commonTraps,
    summarySchema: row.unit.summarySchema,
    activeRecallPrompts: row.unit.activeRecallPrompts,
    progressiveExercises: row.unit.progressiveExercises,
    masteryCriteria: row.unit.masteryCriteria,
    examDivergences: row.unit.examDivergences,
    licenseNote: row.unit.licenseNote,
    batchTag: row.unit.batchTag,
    progress: {
      status: sched?.validationStatus ?? 'not_started',
      lessonReadAt: p?.lessonReadAt ? p.lessonReadAt.toISOString() : null,
      lessonReadingSeconds: p?.lessonReadingSeconds ?? 0,
      videoWatchedSeconds: p?.videoWatchedSeconds ?? 0,
      videoCompletedAt: p?.videoCompletedAt ? p.videoCompletedAt.toISOString() : null,
      noteCompletedAt: p?.noteCompletedAt ? p.noteCompletedAt.toISOString() : null,
      questionsValidatedAt: p?.questionsValidatedAt
        ? p.questionsValidatedAt.toISOString()
        : null,
    },
    note: n
      ? {
          id: n.id,
          title: n.title,
          summaryMarkdown: n.summaryMarkdown,
          activeRecallAnswers: n.activeRecallAnswers ?? {},
          keyTakeaways: n.keyTakeaways ?? [],
          wordCount: n.wordCount,
          updatedAt: n.updatedAt.toISOString(),
        }
      : null,
    annotations: ctx.annotationsByUnit.get(unitId) ?? [],
    videos: ctx.videosByUnit.get(unitId) ?? [],
    skillStats: {
      unseenAvailable: row.unit.skillId
        ? (ctx.state.unseenAvailableBySkill.get(row.unit.skillId) ?? 0)
        : 0,
      unseenReliableTotal: diag?.mastery.sampleProgress.current ?? 0,
      reliableAccuracy: diag?.mastery.reliableAccuracy ?? null,
      masteryStatus: diag?.mastery.status ?? null,
    },
  };
}

export async function getTodayStudyPlan(
  db: Database,
  userId: string,
  options?: { unitSlugOverride?: string | null; forceRecalculate?: boolean }
): Promise<TodayStudyPlanDTO> {
  const ctx = await loadLibraryContext(db, userId);
  const planDate = toBahiaDateKey(ctx.now);
  const schedule = buildAdaptiveDailySchedule({
    units: ctx.scheduleInputs,
    skillCandidates: ctx.scoredCandidates,
    dailyMinutesTarget: ctx.state.profile.dailyMinutesTarget,
    unitSlugOverride: options?.unitSlugOverride ?? null,
  });

  if (schedule.primaryUnit && !options?.unitSlugOverride) {
    await db
      .insert(dailyStudyPlans)
      .values({
        userId,
        planDate,
        primaryUnitId: schedule.primaryUnit.id,
        alternativeUnitId: schedule.alternativeUnit?.id ?? null,
        dailyMinutesTarget: ctx.state.profile.dailyMinutesTarget,
        rationale: schedule.rationale,
        queueSnapshot: schedule.upcomingQueue,
        timeAllocation: schedule.timeAllocation,
        recalculatedAt: ctx.now,
      })
      .onConflictDoUpdate({
        target: [dailyStudyPlans.userId, dailyStudyPlans.planDate],
        set: {
          primaryUnitId: schedule.primaryUnit.id,
          alternativeUnitId: schedule.alternativeUnit?.id ?? null,
          dailyMinutesTarget: ctx.state.profile.dailyMinutesTarget,
          rationale: schedule.rationale,
          queueSnapshot: schedule.upcomingQueue,
          timeAllocation: schedule.timeAllocation,
          recalculatedAt: ctx.now,
        },
      });
  }

  let totalNotesWords = 0;
  for (const n of ctx.noteMap.values()) totalNotesWords += n.wordCount;
  let totalVideoSeconds = 0;
  for (const vp of ctx.videoProgMap.values()) totalVideoSeconds += vp.watchedSeconds;

  return {
    planDate,
    dailyMinutesTarget: ctx.state.profile.dailyMinutesTarget,
    rationale: schedule.rationale,
    timeAllocation: schedule.timeAllocation,
    primaryUnit: schedule.primaryUnit
      ? buildFullUnitDTO(ctx, schedule.primaryUnit.id)
      : null,
    alternativeUnit: schedule.alternativeUnit
      ? {
          id: schedule.alternativeUnit.id,
          code: schedule.alternativeUnit.code,
          slug: schedule.alternativeUnit.slug,
          title: schedule.alternativeUnit.title,
          subjectName: schedule.alternativeUnit.subjectName,
          estimatedMinutes: schedule.alternativeUnit.estimatedMinutes,
        }
      : null,
    upcomingQueue: schedule.upcomingQueue,
    librarySummary: {
      totalUnits: ctx.scheduleInputs.length,
      validatedCount: ctx.scheduleInputs.filter((u) => u.validationStatus === 'validated')
        .length,
      studiedCount: ctx.scheduleInputs.filter((u) => u.validationStatus === 'studied')
        .length,
      inProgressCount: ctx.scheduleInputs.filter((u) => u.validationStatus === 'in_progress')
        .length,
      totalNotesWords,
      totalVideoMinutesWatched: Math.floor(totalVideoSeconds / 60),
    },
  };
}

export async function getStudyUnitDetail(
  db: Database,
  userId: string,
  slug: string
): Promise<StudyUnitFullDTO | null> {
  const ctx = await loadLibraryContext(db, userId);
  const match = ctx.unitRows.find((r) => r.unit.slug === slug);
  if (!match) return null;
  return buildFullUnitDTO(ctx, match.unit.id);
}

export async function getStudyHubData(db: Database, userId: string) {
  const ctx = await loadLibraryContext(db, userId);
  const schedule = buildAdaptiveDailySchedule({
    units: ctx.scheduleInputs,
    skillCandidates: ctx.scoredCandidates,
    dailyMinutesTarget: ctx.state.profile.dailyMinutesTarget,
  });

  const units = ctx.unitRows.map((row) => {
    const sched = ctx.scheduleInputs.find((s) => s.id === row.unit.id);
    const n = ctx.noteMap.get(row.unit.id);
    const videos = ctx.videosByUnit.get(row.unit.id) ?? [];
    const directVideosCount = videos.filter((v) => v.lessonType !== 'pesquisa_curada').length;
    return {
      id: row.unit.id,
      code: row.unit.code,
      slug: row.unit.slug,
      subjectName: row.subjectName,
      subjectSlug: row.subjectSlug,
      skillCode: row.skillCode,
      title: row.unit.title,
      contentArea: row.unit.contentArea,
      curriculumScope: row.unit.curriculumScope,
      priority: row.unit.priority,
      estimatedMinutes: row.unit.estimatedMinutes,
      status: sched?.validationStatus ?? 'not_started',
      videosCount: directVideosCount,
      totalVideoResourcesCount: videos.length,
      noteWordCount: n?.wordCount ?? 0,
      hasLessonRead: Boolean(sched?.lessonReadAt),
    };
  });

  const qCountRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(questions)
    .where(eq(questions.status, 'published'));

  return {
    dailyMinutesTarget: ctx.state.profile.dailyMinutesTarget,
    timeAllocation: schedule.timeAllocation,
    primaryUnitSlug: schedule.primaryUnit?.slug ?? null,
    upcomingQueue: schedule.upcomingQueue,
    units,
    publishedQuestionsTotal: qCountRows[0]?.count ?? 0,
  };
}

export async function getVideoLibraryData(db: Database, userId: string) {
  const [videoRows, progRows, channelRows] = await Promise.all([
    db
      .select({
        video: videoLessons,
        subjectName: subjects.name,
        subjectSlug: subjects.slug,
        unitSlug: studyUnits.slug,
        unitTitle: studyUnits.title,
      })
      .from(videoLessons)
      .innerJoin(subjects, eq(videoLessons.subjectId, subjects.id))
      .leftJoin(studyUnits, eq(videoLessons.studyUnitId, studyUnits.id))
      .orderBy(asc(videoLessons.displayOrder)),
    db
      .select()
      .from(userVideoProgress)
      .where(eq(userVideoProgress.userId, userId)),
    db
      .select()
      .from(monitoredChannels)
      .orderBy(asc(monitoredChannels.displayOrder)),
  ]);

  const progMap = new Map(progRows.map((p) => [p.videoLessonId, p]));
  return {
    videos: videoRows.map((r) => {
      const vp = progMap.get(r.video.id);
      return {
        id: r.video.id,
        slug: r.video.slug,
        title: r.video.title,
        subjectName: r.subjectName,
        subjectSlug: r.subjectSlug,
        unitSlug: r.unitSlug,
        unitTitle: r.unitTitle,
        lessonType: r.video.lessonType,
        instructor: r.video.instructor,
        channelName: r.video.channelName,
        videoUrl: r.video.videoUrl,
        youtubeVideoId: r.video.youtubeVideoId,
        provider: r.video.provider,
        priority: r.video.priority,
        requiresLegalCheck: r.video.requiresLegalCheck,
        associatedMaterial: r.video.associatedMaterial,
        notes: r.video.notes,
        watchedSeconds: vp?.watchedSeconds ?? 0,
        completed: vp?.completed ?? false,
      };
    }),
    channels: channelRows,
  };
}

export async function getNotebookData(db: Database, userId: string) {
  const rows = await db
    .select({
      note: userStudyNotes,
      unitCode: studyUnits.code,
      unitSlug: studyUnits.slug,
      unitTitle: studyUnits.title,
      subjectName: subjects.name,
      subjectSlug: subjects.slug,
    })
    .from(userStudyNotes)
    .innerJoin(studyUnits, eq(userStudyNotes.studyUnitId, studyUnits.id))
    .innerJoin(subjects, eq(studyUnits.subjectId, subjects.id))
    .where(eq(userStudyNotes.userId, userId))
    .orderBy(desc(userStudyNotes.updatedAt));

  return rows.map((r) => ({
    id: r.note.id,
    unitCode: r.unitCode,
    unitSlug: r.unitSlug,
    unitTitle: r.unitTitle,
    subjectName: r.subjectName,
    subjectSlug: r.subjectSlug,
    title: r.note.title,
    summaryMarkdown: r.note.summaryMarkdown,
    keyTakeaways: r.note.keyTakeaways ?? [],
    wordCount: r.note.wordCount,
    recallAnswersCount: countFilledRecallAnswers(r.note.activeRecallAnswers),
    updatedAt: r.note.updatedAt.toISOString(),
  }));
}

export async function getNotebookAnnotations(db: Database, userId: string) {
  const rows = await db
    .select({
      annotation: userStudyAnnotations,
      unitCode: studyUnits.code,
      unitSlug: studyUnits.slug,
      unitTitle: studyUnits.title,
      subjectName: subjects.name,
    })
    .from(userStudyAnnotations)
    .innerJoin(studyUnits, eq(userStudyAnnotations.studyUnitId, studyUnits.id))
    .innerJoin(subjects, eq(studyUnits.subjectId, subjects.id))
    .where(eq(userStudyAnnotations.userId, userId))
    .orderBy(desc(userStudyAnnotations.updatedAt))
    .limit(100);

  return rows.map((r) => ({
    id: r.annotation.id,
    unitCode: r.unitCode,
    unitSlug: r.unitSlug,
    unitTitle: r.unitTitle,
    subjectName: r.subjectName,
    kind: r.annotation.kind,
    color: r.annotation.color,
    selectedText: r.annotation.selectedText,
    commentText: r.annotation.commentText,
    updatedAt: r.annotation.updatedAt.toISOString(),
  }));
}

export async function getSourcesAndRepertoireData(db: Database) {
  const [sources, cards] = await Promise.all([
    db
      .select()
      .from(knowledgeSources)
      .orderBy(asc(knowledgeSources.hierarchyTier), asc(knowledgeSources.category), asc(knowledgeSources.title)),
    db
      .select()
      .from(repertoireCards)
      .orderBy(asc(repertoireCards.displayOrder)),
  ]);

  const statusCounts = sources.reduce<Record<string, number>>((acc, s) => {
    acc[s.acquisitionStatus] = (acc[s.acquisitionStatus] ?? 0) + 1;
    return acc;
  }, {});

  return { sources, cards, statusCounts };
}
