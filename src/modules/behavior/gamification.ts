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

export const XP_SOURCE_LABELS: Record<string, string> = {
  novel_correct_reliable: 'Acerto em questão inédita',
  error_diagnosed: 'Diagnóstico de erro',
  review_completed: 'Revisão concluída',
  valid_session_completed: 'Sessão concluída',
  skill_recovered: 'Habilidade recuperada',
  exam_completed: 'Simulado concluído',
  retained_mastery_confirmed: 'Domínio confirmado',
  mission_completed: 'Missão concluída',
};

export interface PedagogicalLevelSpec {
  level: number;
  code: string;
  name: string;
  corps: 'Formação' | 'Praças' | 'Praça Especial' | 'Oficiais';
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
    code: 'CAD I',
    name: 'Cadete I',
    corps: 'Formação',
    minXp: 0,
    minUniqueNovelReliable: 0,
    minActiveDays30d: 0,
    minConsolidatedSkills: 0,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: 'Ingresso na preparação',
  },
  {
    level: 2,
    code: 'CAD II',
    name: 'Cadete II',
    corps: 'Formação',
    minXp: 100,
    minUniqueNovelReliable: 10,
    minActiveDays30d: 0,
    minConsolidatedSkills: 0,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '10 questões inéditas com segurança',
  },
  {
    level: 3,
    code: 'CAD III',
    name: 'Cadete III',
    corps: 'Formação',
    minXp: 250,
    minUniqueNovelReliable: 25,
    minActiveDays30d: 3,
    minConsolidatedSkills: 0,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '25 inéditas e 3 dias ativos',
  },
  {
    level: 4,
    code: 'AL SD',
    name: 'Aluno-Soldado',
    corps: 'Formação',
    minXp: 450,
    minUniqueNovelReliable: 45,
    minActiveDays30d: 5,
    minConsolidatedSkills: 0,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '45 inéditas e 5 dias ativos',
  },
  {
    level: 5,
    code: 'SD 2ª CL',
    name: 'Soldado 2ª Classe',
    corps: 'Praças',
    minXp: 700,
    minUniqueNovelReliable: 70,
    minActiveDays30d: 7,
    minConsolidatedSkills: 1,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '70 inéditas e 1 habilidade consolidada',
  },
  {
    level: 6,
    code: 'SD 1ª CL',
    name: 'Soldado 1ª Classe',
    corps: 'Praças',
    minXp: 1000,
    minUniqueNovelReliable: 100,
    minActiveDays30d: 8,
    minConsolidatedSkills: 2,
    minSubmittedExams: 0,
    minReliableAccuracy: 0,
    milestoneLabel: '100 inéditas e 2 habilidades',
  },
  {
    level: 7,
    code: 'CB PM',
    name: 'Cabo',
    corps: 'Praças',
    minXp: 1400,
    minUniqueNovelReliable: 140,
    minActiveDays30d: 10,
    minConsolidatedSkills: 3,
    minSubmittedExams: 1,
    minReliableAccuracy: 0,
    milestoneLabel: '3 habilidades e 1 simulado',
  },
  {
    level: 8,
    code: '3º SGT PM',
    name: '3º Sargento',
    corps: 'Praças',
    minXp: 1900,
    minUniqueNovelReliable: 190,
    minActiveDays30d: 11,
    minConsolidatedSkills: 4,
    minSubmittedExams: 1,
    minReliableAccuracy: 0,
    milestoneLabel: '4 habilidades e 1 simulado',
  },
  {
    level: 9,
    code: '2º SGT PM',
    name: '2º Sargento',
    corps: 'Praças',
    minXp: 2500,
    minUniqueNovelReliable: 240,
    minActiveDays30d: 12,
    minConsolidatedSkills: 6,
    minSubmittedExams: 1,
    minReliableAccuracy: 0,
    milestoneLabel: '6 habilidades e 1 simulado',
  },
  {
    level: 10,
    code: '1º SGT PM',
    name: '1º Sargento',
    corps: 'Praças',
    minXp: 3200,
    minUniqueNovelReliable: 300,
    minActiveDays30d: 13,
    minConsolidatedSkills: 8,
    minSubmittedExams: 2,
    minReliableAccuracy: 0,
    milestoneLabel: '8 habilidades e 2 simulados',
  },
  {
    level: 11,
    code: 'ST PM',
    name: 'Subtenente',
    corps: 'Praças',
    minXp: 4000,
    minUniqueNovelReliable: 360,
    minActiveDays30d: 14,
    minConsolidatedSkills: 10,
    minSubmittedExams: 2,
    minReliableAccuracy: 0,
    milestoneLabel: '10 habilidades e 2 simulados',
  },
  {
    level: 12,
    code: 'ASP OF',
    name: 'Aspirante-a-Oficial',
    corps: 'Praça Especial',
    minXp: 4900,
    minUniqueNovelReliable: 430,
    minActiveDays30d: 15,
    minConsolidatedSkills: 12,
    minSubmittedExams: 3,
    minReliableAccuracy: 0.7,
    milestoneLabel: '12 habilidades, 3 simulados e 70% real',
  },
  {
    level: 13,
    code: '2º TEN PM',
    name: '2º Tenente',
    corps: 'Oficiais',
    minXp: 5900,
    minUniqueNovelReliable: 500,
    minActiveDays30d: 16,
    minConsolidatedSkills: 14,
    minSubmittedExams: 3,
    minReliableAccuracy: 0.72,
    milestoneLabel: '14 habilidades, 3 simulados e 72% real',
  },
  {
    level: 14,
    code: '1º TEN PM',
    name: '1º Tenente',
    corps: 'Oficiais',
    minXp: 7000,
    minUniqueNovelReliable: 580,
    minActiveDays30d: 17,
    minConsolidatedSkills: 16,
    minSubmittedExams: 4,
    minReliableAccuracy: 0.75,
    milestoneLabel: '16 habilidades, 4 simulados e 75% real',
  },
  {
    level: 15,
    code: 'CAP PM',
    name: 'Capitão',
    corps: 'Oficiais',
    minXp: 8300,
    minUniqueNovelReliable: 660,
    minActiveDays30d: 18,
    minConsolidatedSkills: 18,
    minSubmittedExams: 4,
    minReliableAccuracy: 0.77,
    milestoneLabel: '18 habilidades, 4 simulados e 77% real',
  },
  {
    level: 16,
    code: 'MAJ PM',
    name: 'Major',
    corps: 'Oficiais',
    minXp: 9800,
    minUniqueNovelReliable: 750,
    minActiveDays30d: 19,
    minConsolidatedSkills: 20,
    minSubmittedExams: 5,
    minReliableAccuracy: 0.8,
    milestoneLabel: '20 habilidades, 5 simulados e 80% real',
  },
  {
    level: 17,
    code: 'TC PM',
    name: 'Tenente-Coronel',
    corps: 'Oficiais',
    minXp: 11500,
    minUniqueNovelReliable: 850,
    minActiveDays30d: 20,
    minConsolidatedSkills: 22,
    minSubmittedExams: 6,
    minReliableAccuracy: 0.82,
    milestoneLabel: '22 habilidades, 6 simulados e 82% real',
  },
  {
    level: 18,
    code: 'CEL PM',
    name: 'Coronel',
    corps: 'Oficiais',
    minXp: 13500,
    minUniqueNovelReliable: 950,
    minActiveDays30d: 22,
    minConsolidatedSkills: 25,
    minSubmittedExams: 7,
    minReliableAccuracy: 0.85,
    milestoneLabel: '25 habilidades, 7 simulados e 85% real',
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
      `Dias ativos nos últimos 30d: ${snap.activeLearningDays30d}/${next.minActiveDays30d}`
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
    title: 'Batismo de Fogo',
    description: 'Concluir 1 simulado ou 20 questões inéditas com segurança.',
    category: 'ritmo',
    evaluate: (s) => ({
      unlocked: s.submittedExamsCount >= 1 || s.unseenReliableTotal >= 20,
      current: Math.min(20, s.submittedExamsCount >= 1 ? 20 : s.unseenReliableTotal),
      target: 20,
    }),
  },
  {
    code: 'constancia_7d',
    title: 'Guarda Firme',
    description: 'Manter 7 dias seguidos de estudo válido.',
    category: 'ritmo',
    evaluate: (s) => ({
      unlocked: s.longestStreak >= 7,
      current: Math.min(7, s.longestStreak),
      target: 7,
    }),
  },
  {
    code: 'cem_unicas',
    title: 'Centurião',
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
    title: 'Tiro Certeiro',
    description: 'Alcançar 90% de acerto real em pelo menos 30 inéditas.',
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
    title: 'Memória Blindada',
    description: 'Concluir 5 revisões espaçadas com bom aproveitamento.',
    category: 'dominio',
    evaluate: (s) => ({
      unlocked: s.completedReviewsCount >= 5,
      current: Math.min(5, s.completedReviewsCount),
      target: 5,
    }),
  },
  {
    code: 'recuperacao_erros',
    title: 'Olho Clínico',
    description: 'Classificar 10 erros para corrigir a causa raiz.',
    category: 'precisao',
    evaluate: (s) => ({
      unlocked: s.diagnosedErrorsCount >= 10,
      current: Math.min(10, s.diagnosedErrorsCount),
      target: 10,
    }),
  },
  {
    code: 'estrategista_3sim',
    title: 'Prova de Fogo',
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
    title: 'Terreno Dominado',
    description: 'Consolidar pelo menos 1 habilidade do edital com retenção.',
    category: 'dominio',
    evaluate: (s) => ({
      unlocked: s.dominatedSkillsCount >= 1 || s.consolidatedSkillsCount >= 1,
      current: Math.min(1, s.consolidatedSkillsCount),
      target: 1,
    }),
  },
  {
    code: 'resiliencia',
    title: 'Retorno à Linha',
    description: 'Retomar a sequência após uma pausa fora da rotina.',
    category: 'ritmo',
    evaluate: (s) => ({
      unlocked: s.resilienceResumed,
      current: s.resilienceResumed ? 1 : 0,
      target: 1,
    }),
  },
  {
    code: 'polimata',
    title: 'Domínio Geral',
    description: 'Consolidar habilidades em pelo menos 3 disciplinas distintas.',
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
