import type { HeatmapActivityKind } from '@/modules/behavior/streak';

export interface ShareCardStreakPayload {
  kind: 'streak';
  userName?: string;
  currentStreak: number;
  longestStreak: number;
  totalStudiedDays90d: number;
  totalPracticedDays90d: number;
  totalBothDays90d: number;
  activeLearningDays30d: number;
  todayStudied: boolean;
  todayPracticed: boolean;
  rankName: string;
  rankCode: string;
  recentDays?: Array<{ date: string; activityKind: HeatmapActivityKind }>;
}

export interface ShareCardGoalPayload {
  kind: 'goal';
  userName?: string;
  scopeLabel: string;
  title: string;
  description: string;
  currentCount: number;
  targetCount: number;
  xpReward: number;
  completed: boolean;
  currentStreak: number;
}

export interface ShareCardAchievementPayload {
  kind: 'achievement';
  userName?: string;
  title: string;
  description: string;
  category: string;
  current: number;
  target: number;
  unlocked: boolean;
  awardedAt?: string | null;
  rankName: string;
  rankCode: string;
}

export interface ShareCardRankPayload {
  kind: 'rank';
  userName?: string;
  level: number;
  code: string;
  name: string;
  corps: string;
  totalXp: number;
  currentStreak: number;
  nextRankName?: string | null;
}

export type ShareCardPayload =
  | ShareCardStreakPayload
  | ShareCardGoalPayload
  | ShareCardAchievementPayload
  | ShareCardRankPayload;

export interface ShareCardTextResult {
  title: string;
  text: string;
  filename: string;
  whatsappUrl: string;
}

function slugifySegment(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function firstName(userName?: string): string {
  const trimmed = (userName ?? '').trim();
  if (!trimmed) return '';
  return trimmed.split(/\s+/)[0] ?? '';
}

export function formatBahiaDateShort(isoOrDate?: string | Date | null): string {
  const date = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Bahia',
  }).format(date);
}

export function buildShareCardText(
  payload: ShareCardPayload,
  options?: { referralUrl?: string | null }
): ShareCardTextResult {
  const candidate = firstName(payload.userName);
  const authorSuffix = candidate ? ` — ${candidate}` : '';

  let title = 'PMBA90 — Registro de Preparação';
  let text = '';
  let filename = 'pmba90-registro.png';

  switch (payload.kind) {
    case 'streak': {
      title = `Sequência de ${payload.currentStreak}d — PMBA90`;
      const todayParts: string[] = [];
      if (payload.todayStudied) todayParts.push('estudo concluído');
      if (payload.todayPracticed) todayParts.push('prática concluída');
      const todayLine =
        todayParts.length > 0 ? `\nHoje: ${todayParts.join(' + ')}.` : '';

      text = [
        `PMBA90 · Sequência de ${payload.currentStreak} dia(s)${authorSuffix}`,
        `Recorde: ${payload.longestStreak}d · Patente: ${payload.rankName} (${payload.rankCode})`,
        `Últimos 90d: ${payload.totalStudiedDays90d}d estudados · ${payload.totalPracticedDays90d}d praticados · ${payload.totalBothDays90d}d completos`,
        `Constância 30d: ${payload.activeLearningDays30d} dia(s) ativos.${todayLine}`,
        '90 dias de preparação para a PMBA.',
      ].join('\n');
      filename = `pmba90-streak-${Math.max(0, Math.round(payload.currentStreak))}d.png`;
      break;
    }

    case 'goal': {
      const pct = Math.min(
        100,
        Math.round(
          (payload.currentCount / Math.max(1, payload.targetCount)) * 100
        )
      );
      const statusLabel = payload.completed ? 'Meta concluída' : 'Meta em andamento';
      title = `${statusLabel}: ${payload.title} — PMBA90`;
      text = [
        `PMBA90 · ${statusLabel} (${payload.scopeLabel})${authorSuffix}`,
        `${payload.title}: ${payload.currentCount}/${payload.targetCount} (${pct}%) · +${payload.xpReward} XP`,
        payload.description,
        `Sequência atual: ${payload.currentStreak}d.`,
      ].join('\n');
      const slug = slugifySegment(payload.title) || 'progresso';
      filename = `pmba90-meta-${slug}.png`;
      break;
    }

    case 'achievement': {
      const statusLabel = payload.unlocked
        ? 'Condecoração conquistada'
        : 'Condecoração em progresso';
      title = `${statusLabel}: ${payload.title} — PMBA90`;
      const awardedLine =
        payload.unlocked && payload.awardedAt
          ? `Conquistada em ${formatBahiaDateShort(payload.awardedAt)} · `
          : '';
      text = [
        `PMBA90 · ${statusLabel}${authorSuffix}`,
        `${payload.title} (${payload.current}/${payload.target})`,
        payload.description,
        `${awardedLine}Patente atual: ${payload.rankName} (${payload.rankCode}).`,
      ].join('\n');
      const slug = slugifySegment(payload.title) || 'conquista';
      filename = `pmba90-conquista-${slug}.png`;
      break;
    }

    case 'rank': {
      title = `Patente ${payload.name} (${payload.code}) — PMBA90`;
      const nextLine = payload.nextRankName
        ? ` · Próxima: ${payload.nextRankName}`
        : '';
      text = [
        `PMBA90 · Patente atual${authorSuffix}`,
        `${payload.name} (${payload.code}) · ${payload.corps}`,
        `${payload.totalXp} XP · Sequência: ${payload.currentStreak}d${nextLine}`,
        '90 dias de preparação para a PMBA.',
      ].join('\n');
      const slug = slugifySegment(payload.code || payload.name) || 'patente';
      filename = `pmba90-patente-${slug}.png`;
      break;
    }
  }

  const referralUrl = options?.referralUrl?.trim();
  const finalText = referralUrl
    ? `${text}\n\nTreine com R$ 20 de desconto pelo meu link: ${referralUrl}`
    : text;

  return {
    title,
    text: finalText,
    filename,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(finalText)}`,
  };
}
