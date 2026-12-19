import { z } from 'zod';

export const REPORT_CATEGORIES = [
  'gabarito',
  'enunciado',
  'texto_base',
  'comentario',
  'legislacao_desatualizada',
  'outro',
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  gabarito: 'Gabarito incorreto ou divergente',
  enunciado: 'Erro no enunciado ou alternativas',
  texto_base: 'Texto-base ausente ou incompleto',
  comentario: 'Imprecisão no comentário / fundamentação',
  legislacao_desatualizada: 'Legislação desatualizada',
  outro: 'Outro motivo',
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: 'Aberto',
  resolved: 'Resolvido',
  dismissed: 'Descartado',
};

export const createQuestionReportSchema = z.object({
  questionVersionId: z.string().uuid(),
  category: z.enum(REPORT_CATEGORIES),
  description: z.string().trim().max(1000).optional(),
});

export const updateQuestionReportSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  resolutionNotes: z.string().trim().max(1000).optional(),
});
