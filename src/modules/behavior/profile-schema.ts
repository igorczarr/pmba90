import { z } from 'zod';

export const STUDY_PROFILE_TIERS = [
  'manutencao',
  'regular',
  'intensivo',
  'imersao',
] as const;

export type StudyProfileTier = (typeof STUDY_PROFILE_TIERS)[number];

export interface ProfilePreset {
  tier: StudyProfileTier;
  label: string;
  description: string;
  dailyMinutesTarget: number;
  dailyQuestionsTarget: number;
  weeklyDaysTarget: number;
}

export const PROFILE_PRESETS: Record<StudyProfileTier, ProfilePreset> = {
  manutencao: {
    tier: 'manutencao',
    label: 'Manutenção',
    description: 'Dias apertados — mantém retenção e consistência mínima.',
    dailyMinutesTarget: 15,
    dailyQuestionsTarget: 8,
    weeklyDaysTarget: 5,
  },
  regular: {
    tier: 'regular',
    label: 'Regular',
    description: 'Ritmo sustentável com inéditas e revisões diárias.',
    dailyMinutesTarget: 30,
    dailyQuestionsTarget: 15,
    weeklyDaysTarget: 6,
  },
  intensivo: {
    tier: 'intensivo',
    label: 'Intensivo',
    description: 'Avanço rápido em disciplinas de alto peso no edital.',
    dailyMinutesTarget: 60,
    dailyQuestionsTarget: 30,
    weeklyDaysTarget: 6,
  },
  imersao: {
    tier: 'imersao',
    label: 'Imersão',
    description: 'Reta final — alto volume qualificado e revisão completa.',
    dailyMinutesTarget: 90,
    dailyQuestionsTarget: 45,
    weeklyDaysTarget: 6,
  },
};

export const WEEKDAY_LABELS: Record<number, string> = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
};

export const implementationIntentionSchema = z.object({
  id: z.string().min(1).max(64),
  trigger: z.string().trim().min(3).max(160),
  action: z.string().trim().min(3).max(160),
  durationMinutes: z.number().int().min(5).max(240),
});

export const CANDIDATE_GENDERS = ['masculino', 'feminino'] as const;
export const COMPETITION_MODALITIES = ['ampla', 'negros'] as const;

export const updateTargetRegionSchema = z.object({
  targetRegionCode: z
    .string()
    .trim()
    .regex(/^REG-0[1-9]$/, 'Código de região PMBA inválido.'),
  targetGender: z.enum(CANDIDATE_GENDERS),
  targetModality: z.enum(COMPETITION_MODALITIES),
});

export const updateStudyProfileSchema = z.object({
  profileTier: z.enum(STUDY_PROFILE_TIERS),
  dailyMinutesTarget: z.number().int().min(5).max(240),
  dailyQuestionsTarget: z.number().int().min(3).max(120),
  weeklyDaysTarget: z.number().int().min(1).max(7),
  scheduledRestWeekday: z.number().int().min(0).max(6).nullable(),
  implementationIntentions: z.array(implementationIntentionSchema).max(5),
  targetRegionCode: z
    .string()
    .trim()
    .regex(/^REG-0[1-9]$/)
    .nullable()
    .optional(),
  targetGender: z.enum(CANDIDATE_GENDERS).nullable().optional(),
  targetModality: z.enum(COMPETITION_MODALITIES).nullable().optional(),
});

export const respondRecommendationSchema = z.object({
  outcome: z.enum(['accepted', 'skipped']),
});
