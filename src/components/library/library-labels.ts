export type AppBadgeVariant =
  | 'neutral'
  | 'accent'
  | 'tactical'
  | 'success'
  | 'warning'
  | 'danger';

export const SCOPE_LABELS: Record<string, string> = {
  especifico_pmba: 'Específico PMBA',
  nucleo_comum_regional: 'Núcleo Comum',
  complementar: 'Complementar',
  atualidades: 'Atualidades',
  repertorio_redacao: 'Repertório',
  formacao_profissional: 'Formação Complementar',
};

export const UNIT_STATUS_META: Record<
  string,
  { label: string; variant: AppBadgeVariant }
> = {
  not_started: { label: 'Não iniciada', variant: 'neutral' },
  in_progress: { label: 'Em andamento', variant: 'warning' },
  studied: { label: 'Estudada', variant: 'tactical' },
  validated: { label: 'Validada', variant: 'success' },
};

export const SOURCE_STATUS_META: Record<
  string,
  { label: string; variant: AppBadgeVariant }
> = {
  acquired: { label: 'Baixada e extraída', variant: 'success' },
  metadata_only: { label: 'Índice / metadados', variant: 'tactical' },
  manual_required: { label: 'Coleta manual', variant: 'warning' },
  unavailable: { label: 'Indisponível', variant: 'danger' },
};

export const LESSON_TYPE_LABELS: Record<string, string> = {
  teorica: 'Teórica',
  resolucao: 'Resolução',
  revisao: 'Revisão',
  atualizacao: 'Atualização',
  pesquisa_curada: 'Acervo de busca',
};

export function formatMinutesLabel(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}
