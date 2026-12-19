import type { Database, TransactionDatabase } from '@/db';
import { achievementAwards, xpLedger } from '@/db/schema';

export const XP_VALUES = {
  novel_correct_reliable: 5,
  error_diagnosed: 10,
  review_completed: 15,
  valid_session_completed: 20,
  skill_recovered: 25,
  exam_completed: 40,
  retained_mastery_confirmed: 100,
} as const;

export interface PedagogicalLevelSpec {
  level: number;
  name: string;
  minXp: number;
  minUniqueNovelReliable: number;
  minActiveDays30d: number;
  minConsolidatedSkills: number;
  minSubmittedExams: number;
  minReliableAccuracy: number;
  milestoneLabel: string;
}

export const PEDAGOGICAL_LEVELS: readonly PedagogicalLevelSpec[] = [
  {
    level: 1,
    name: 'Iniciante',
    minXp: 0,
    minUniqueNovelReliable: 0,
    minActiveDays30d: 0,
    minConsolidatedSkills: 0,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: 'Ponto de partida da jornada',
  },
  {
    level: 2,
    name: 'Fundamentação',
    minXp: 150,
    minUniqueNovelReliable: 20,
    minActiveDays30d: 0,
    minConsolidatedSkills: 0,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '20 inéditas confiáveis',
  },
  {
    level: 3,
    name: 'Consistência',
    minXp: 400,
    minUniqueNovelReliable: 40,
    minActiveDays30d: 7,
    minConsolidatedSkills: 0,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '7 dias ativos em 30d',
  },
  {
    level: 4,
    name: 'Precisão',
    minXp: 800,
    minUniqueNovelReliable: 80,
    minActiveDays30d: 7,
    minConsolidatedSkills: 1,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '1 habilidade consolidada',
  },
  {
    level: 5,
    name: 'Consolidação',
    minXp: 1500,
    minUniqueNovelReliable: 150,
    minActiveDays30d: 10,
    minConsolidatedSkills: 3,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '3 habilidades consolidadas',
  },
  {
    level: 6,
    name: 'Competitividade',
    minXp: 2600,
    minUniqueNovelReliable: 250,
    minActiveDays30d: 12,
    minConsolidatedSkills: 6,
    minSubmittedExams: 1,
    minReliableAccuracy: 0,
    milestoneLabel: '6 habilidades + 1 simulado',
  },
  {
    level: 7,
    name: 'Alta Performance',
    minXp: 4200,
    minUniqueNovelReliable: 400,
    minActiveDays30d: 15,
    minConsolidatedSkills: 10,
    minSubmittedExams: 3,
    minReliableAccuracy: 0,
    milestoneLabel: '10 habilidades + 3 simulados',
  },
  {
    level: 8,
    name: 'Excelência',
    minXp: 6500,
    minUniqueNovelReliable: 600,
    minActiveDays30d: 18,
    minConsolidatedSkills: 15,
    minSubmittedExams: 5,
    minReliableAccuracy: 0.8,
    milestoneLabel: '15 habilidades + ≥ 80% inédita confiável',
  },
];

export interface LearnerProgressSnapshot {
  totalXp: number;
  unseenReliableTotal: number;
  uniqueQuestions: number;
  reliableUnseenAccuracy: number | null;
  activeLearningDays30d: number;
  longestStreak: number;
  currentStreak: number;
  consolidatedSkillsCount: number;
  dominatedSkillsCount: number;
  consolidatedSubjectsCount: number;
  submittedExamsCount: number;
  diagnosedErrorsCount: number;
  completedReviewsCount: number;
  resilienceResumed: boolean;
}

export interface LevelProgressResult {
  current: PedagogicalLevelSpec;
  next: PedagogicalLevelSpec | null;
  xpProgressPct: number;
  xpToNext: number;
  missingMilestones: string[];
}

export function evaluatePedagogicalLevel(
  snap: LearnerProgressSnapshot
): LevelProgressResult {
  let current = PEDAGOGICAL_LEVELS[0]!;
  for (const lvl of PEDAGOGICAL_LEVELS) {
    const meetsXp = snap.totalXp >= lvl.minXp;
    const meetsUnique = snap.unseenReliableTotal >= lvl.minUniqueNovelReliable;
    const meetsDays = snap.activeLearningDays30d >= lvl.minActiveDays30d;
    const meetsSkills =
      snap.consolidatedSkillsCount >= lvl.minConsolidatedSkills;
    const meetsExams = snap.submittedExamsCount >= lvl.minSubmittedExams;
    const meetsAcc =
      lvl.minReliableAccuracy === 0 ||
      (snap.reliableUnseenAccuracy ?? 0) >= lvl.minReliableAccuracy;

    if (
      meetsXp &&
      meetsUnique &&
      meetsDays &&
      meetsSkills &&
      meetsExams &&
      meetsAcc
    ) {
      current = lvl;
    } else {
      break;
    }
  }

  const next =
    PEDAGOGICAL_LEVELS.find((l) => l.level === current.level + 1) ?? null;

  if (!next) {
    return {
      current,
      next: null,
      xpProgressPct: 100,
      xpToNext: 0,
      missingMilestones: [],
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const xpProgressPct = Math.max(
    0,
    Math.min(100, Math.round(((snap.totalXp - current.minXp) / span) * 100))
  );
  const missingMilestones: string[] = [];
  if (snap.totalXp < next.minXp) {
    missingMilestones.push(`Faltam ${next.minXp - snap.totalXp} XP`);
  }
  if (snap.unseenReliableTotal < next.minUniqueNovelReliable) {
    missingMilestones.push(
      `Inéditas confiáveis: ${snap.unseenReliableTotal}/${next.minUniqueNovelReliable}`
    );
  }
  if (snap.activeLearningDays30d < next.minActiveDays30d) {
    missingMilestones.push(
      `Dias ativos (30d): ${snap.activeLearningDays30d}/${next.minActiveDays30d}`
    );
  }
  if (snap.consolidatedSkillsCount < next.minConsolidatedSkills) {
    missingMilestones.push(
      `Habilidades consolidadas: ${snap.consolidatedSkillsCount}/${next.minConsolidatedSkills}`
    );
  }
  if (snap.submittedExamsCount < next.minSubmittedExams) {
    missingMilestones.push(
      `Simulados finalizados: ${snap.submittedExamsCount}/${next.minSubmittedExams}`
    );
  }
  if (
    next.minReliableAccuracy > 0 &&
    (snap.reliableUnseenAccuracy ?? 0) < next.minReliableAccuracy
  ) {
    missingMilestones.push(
      `Precisão inédita confiável ≥ ${Math.round(next.minReliableAccuracy * 100)}%`
    );
  }

  return {
    current,
    next,
    xpProgressPct,
    xpToNext: Math.max(0, next.minXp - snap.totalXp),
    missingMilestones,
  };
}

export interface AchievementDefinition {
  code: string;
  title: string;
  description: string;
  category: 'ritmo' | 'volume' | 'precisao' | 'dominio' | 'simulados';
  evaluate: (snap: LearnerProgressSnapshot) => {
    unlocked: boolean;
    current: number;
    target: number;
  };
}

export const ACHIEVEMENT_CATALOG: readonly AchievementDefinition[] = [
  {
    code: 'primeiro_passo',
    title: 'Primeiro passo',
    description: 'Concluir 1 simulado/diagnóstico ou 20 inéditas confiáveis.',
    category: 'ritmo',
    evaluate: (s) => ({
      unlocked: s.submittedExamsCount >= 1 || s.unseenReliableTotal >= 20,
      current: Math.min(20, s.submittedExamsCount >= 1 ? 20 : s.unseenReliableTotal),
      target: 20,
    }),
  },
  {
    code: 'constancia_7d',
    title: 'Constância',
    description: 'Alcançar 7 dias consecutivos de estudo válido.',
    category: 'ritmo',
    evaluate: (s) => ({
      unlocked: s.longestStreak >= 7,
      current: Math.min(7, s.longestStreak),
      target: 7,
    }),
  },
  {
    code: 'cem_unicas',
    title: '100 questões únicas',
    description: 'Responder 100 questões diferentes do banco.',
    category: 'volume',
    evaluate: (s) => ({
      unlocked: s.uniqueQuestions >= 100,
      current: Math.min(100, s.uniqueQuestions),
      target: 100,
    }),
  },
  {
    code: 'precisao_90',
    title: 'Precisão de 90%',
    description: 'Atingir ≥ 90% em amostra mínima de 30 inéditas confiáveis.',
    category: 'precisao',
    evaluate: (s) => ({
      unlocked:
        s.unseenReliableTotal >= 30 && (s.reliableUnseenAccuracy ?? 0) >= 0.9,
      current: Math.round((s.reliableUnseenAccuracy ?? 0) * 100),
      target: 90,
    }),
  },
  {
    code: 'retencao_confirmada',
    title: 'Retenção confirmada',
    description: 'Concluir 5 revisões FSRS válidas após intervalo.',
    category: 'dominio',
    evaluate: (s) => ({
      unlocked: s.completedReviewsCount >= 5,
      current: Math.min(5, s.completedReviewsCount),
      target: 5,
    }),
  },
  {
    code: 'recuperacao_erros',
    title: 'Recuperação de erros',
    description: 'Diagnosticar 10 erros/chutes com taxonomia E1–E9.',
    category: 'precisao',
    evaluate: (s) => ({
      unlocked: s.diagnosedErrorsCount >= 10,
      current: Math.min(10, s.diagnosedErrorsCount),
      target: 10,
    }),
  },
  {
    code: 'estrategista_3sim',
    title: 'Estrategista',
    description: 'Finalizar 3 simulados ou provas oficiais completas.',
    category: 'simulados',
    evaluate: (s) => ({
      unlocked: s.submittedExamsCount >= 3,
      current: Math.min(3, s.submittedExamsCount),
      target: 3,
    }),
  },
  {
    code: 'dominio_habilidade',
    title: 'Domínio comprovado',
    description: 'Consolidar pelo menos 1 habilidade com retenção confirmada.',
    category: 'dominio',
    evaluate: (s) => ({
      unlocked: s.dominatedSkillsCount >= 1 || s.consolidatedSkillsCount >= 1,
      current: Math.min(1, s.consolidatedSkillsCount),
      target: 1,
    }),
  },
  {
    code: 'resiliencia',
    title: 'Resiliência',
    description: 'Retomar a sequência após uma pausa não programada.',
    category: 'ritmo',
    evaluate: (s) => ({
      unlocked: s.resilienceResumed,
      current: s.resilienceResumed ? 1 : 0,
      target: 1,
    }),
  },
  {
    code: 'polimata',
    title: 'Polímata PMBA',
    description: 'Consolidar competências em pelo menos 3 disciplinas distintas.',
    category: 'dominio',
    evaluate: (s) => ({
      unlocked: s.consolidatedSubjectsCount >= 3,
      current: Math.min(3, s.consolidatedSubjectsCount),
      target: 3,
    }),
  },
];

export interface EvaluatedAchievement {
  code: string;
  title: string;
  description: string;
  category: AchievementDefinition['category'];
  unlocked: boolean;
  current: number;
  target: number;
  awardedAt: string | null;
}

export function evaluateAchievements(
  snap: LearnerProgressSnapshot,
  awardedMap: Map<string, Date>
): EvaluatedAchievement[] {
  return ACHIEVEMENT_CATALOG.map((def) => {
    const res = def.evaluate(snap);
    const awardedAt = awardedMap.get(def.code);
    return {
      code: def.code,
      title: def.title,
      description: def.description,
      category: def.category,
      unlocked: res.unlocked || Boolean(awardedAt),
      current: res.current,
      target: res.target,
      awardedAt: awardedAt ? awardedAt.toISOString() : null,
    };
  });
}

export async function awardXpIfNew(
  db: Database | TransactionDatabase,
  input: {
    userId: string;
    sourceType: string;
    sourceRefId: string;
    xpAmount: number;
    idempotencyKey: string;
    metadata?: Record<string, unknown>;
  }
): Promise<boolean> {
  if (input.xpAmount <= 0) return false;
  const inserted = await (db as Database)
    .insert(xpLedger)
    .values({
      userId: input.userId,
      sourceType: input.sourceType,
      sourceRefId: input.sourceRefId,
      xpAmount: input.xpAmount,
      idempotencyKey: input.idempotencyKey,
      metadata: input.metadata ?? {},
    })
    .onConflictDoNothing({ target: xpLedger.idempotencyKey })
    .returning({ id: xpLedger.id });
  return inserted.length > 0;
}

export async function recordAchievementIfNew(
  db: Database,
  input: {
    userId: string;
    achievementCode: string;
    evidence?: Record<string, unknown>;
  }
): Promise<boolean> {
  const inserted = await db
    .insert(achievementAwards)
    .values({
      userId: input.userId,
      achievementCode: input.achievementCode,
      evidence: input.evidence ?? {},
    })
    .onConflictDoNothing()
    .returning({ id: achievementAwards.id });
  return inserted.length > 0;
}
