'use client';

import type { HeatmapActivityKind } from '@/modules/behavior/streak';
import {
  formatBahiaDateShort,
  type ShareCardPayload,
} from './share-card-text';

const WIDTH = 1080;
const HEIGHT = 1350;

const COLORS = {
  navy: '#182D3B',
  navyDeep: '#10202B',
  navyPanel: '#203847',
  olive: '#59634D',
  success: '#3E6B48',
  sand: '#D8C9AB',
  ivory: '#F1EFE7',
  brass: '#A88A52',
  brassLight: '#C5A462',
  muted: '#B6C0C6',
  empty: '#243B4B',
} as const;

const DISPLAY_FONT = '"Saira SemiCondensed", "IBM Plex Sans", sans-serif';
const BODY_FONT = '"IBM Plex Sans", sans-serif';
const MONO_FONT = '"IBM Plex Mono", monospace';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || (words.length === 1 && words[0] === '')) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length >= maxLines - 1) {
        current = word;
        break;
      }
      current = word;
    }
  }
  if (current) {
    let tail = current;
    if (ctx.measureText(tail).width > maxWidth) {
      while (tail.length > 1 && ctx.measureText(`${tail}…`).width > maxWidth) {
        tail = tail.slice(0, -1);
      }
      tail = `${tail}…`;
    }
    lines.push(tail);
  }
  return lines.slice(0, maxLines);
}

function drawSteppedSignalLines(ctx: CanvasRenderingContext2D) {
  const paths: Array<{ points: Array<[number, number]>; nodeIndex: number }> = [
    {
      points: [
        [0, 190],
        [240, 190],
        [240, 145],
        [520, 145],
        [520, 210],
        [810, 210],
        [810, 165],
        [1080, 165],
      ],
      nodeIndex: 2,
    },
    {
      points: [
        [0, 990],
        [190, 990],
        [190, 1055],
        [460, 1055],
        [460, 975],
        [720, 975],
        [720, 1040],
        [1080, 1040],
      ],
      nodeIndex: 4,
    },
    {
      points: [
        [0, 1145],
        [330, 1145],
        [330, 1105],
        [630, 1105],
        [630, 1170],
        [920, 1170],
        [920, 1125],
        [1080, 1125],
      ],
      nodeIndex: 3,
    },
  ];

  ctx.save();
  ctx.strokeStyle = 'rgba(241, 239, 231, 0.08)';
  ctx.lineWidth = 2;
  for (const path of paths) {
    const first = path.points[0];
    if (!first) continue;
    ctx.beginPath();
    ctx.moveTo(first[0], first[1]);
    for (let i = 1; i < path.points.length; i += 1) {
      const pt = path.points[i];
      if (!pt) continue;
      ctx.lineTo(pt[0], pt[1]);
    }
    ctx.stroke();

    const node = path.points[path.nodeIndex];
    if (node) {
      ctx.fillStyle = COLORS.olive;
      ctx.fillRect(node[0] - 6, node[1] - 6, 12, 12);
    }
  }
  ctx.restore();
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  options: { bg: string; border: string; color: string }
): number {
  ctx.save();
  ctx.font = `600 22px ${MONO_FONT}`;
  const textWidth = ctx.measureText(label).width;
  const padX = 22;
  const height = 46;
  const width = textWidth + padX * 2;
  ctx.fillStyle = options.bg;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = options.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = options.color;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + padX, y + height / 2 + 1);
  ctx.restore();
  return width;
}

function drawMetricBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  accentColor: string
) {
  ctx.save();
  ctx.fillStyle = COLORS.navyPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(216, 201, 171, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = accentColor;
  ctx.fillRect(x, y, w, 5);

  ctx.font = `600 54px ${DISPLAY_FONT}`;
  ctx.fillStyle = COLORS.ivory;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x + 26, y + 84);

  ctx.font = `500 18px ${MONO_FONT}`;
  ctx.fillStyle = COLORS.sand;
  ctx.fillText(label, x + 26, y + 124);
  ctx.restore();
}

function drawProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pct: number,
  fillColor: string
) {
  ctx.save();
  ctx.fillStyle = COLORS.empty;
  ctx.fillRect(x, y, w, h);
  const clamped = Math.max(0, Math.min(100, pct));
  if (clamped > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, (w * clamped) / 100, h);
  }
  ctx.strokeStyle = 'rgba(216, 201, 171, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function activityColor(kind: HeatmapActivityKind): string {
  switch (kind) {
    case 'both':
      return COLORS.brassLight;
    case 'practiced':
      return COLORS.success;
    case 'studied':
      return COLORS.olive;
    case 'rest':
      return COLORS.sand;
    case 'partial':
      return '#6D7A84';
    default:
      return COLORS.empty;
  }
}

export async function renderShareCardPng(
  payload: ShareCardPayload
): Promise<{ dataUrl: string; blob: Blob }> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback to loaded system fonts
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível neste navegador.');
  }

  // Base background
  ctx.fillStyle = COLORS.navy;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle corner shading
  const grad = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  grad.addColorStop(0, 'rgba(16, 32, 43, 0.5)');
  grad.addColorStop(0.55, 'rgba(24, 45, 59, 0)');
  grad.addColorStop(1, 'rgba(16, 32, 43, 0.65)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawSteppedSignalLines(ctx);

  // Left tactical brass rail
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(0, 0, 14, HEIGHT);

  // Inner frame
  ctx.strokeStyle = 'rgba(216, 201, 171, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, WIDTH - 96, HEIGHT - 96);

  // Header logo + tag
  const logo = await loadImage('/brand/logo-white.png');
  const contentX = 96;
  const contentW = WIDTH - 192;

  if (logo) {
    const logoH = 54;
    const logoW = (logo.naturalWidth / Math.max(1, logo.naturalHeight)) * logoH;
    ctx.drawImage(logo, contentX, 92, logoW, logoH);
  } else {
    ctx.font = `700 44px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.ivory;
    ctx.fillText('PMBA90', contentX, 134);
  }

  ctx.save();
  ctx.font = `500 20px ${MONO_FONT}`;
  ctx.fillStyle = COLORS.sand;
  ctx.textAlign = 'right';
  ctx.fillText('REGISTRO DE PREPARAÇÃO · PMBA', WIDTH - contentX, 126);
  ctx.restore();

  // Header divider
  ctx.fillStyle = 'rgba(216, 201, 171, 0.28)';
  ctx.fillRect(contentX, 180, contentW, 2);

  // Main body per payload kind
  if (payload.kind === 'streak') {
    drawBadge(ctx, 'SEQUÊNCIA ATIVA · ESTUDO & PRÁTICA', contentX, 232, {
      bg: 'rgba(168, 138, 82, 0.16)',
      border: COLORS.brass,
      color: COLORS.brassLight,
    });

    ctx.font = `700 220px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.ivory;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${payload.currentStreak}d`, contentX, 505);

    ctx.font = `600 40px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.brassLight;
    ctx.fillText('DIAS CONSECUTIVOS DE PREPARAÇÃO', contentX, 566);

    ctx.font = `400 28px ${BODY_FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(
      `Recorde: ${payload.longestStreak}d  ·  Patente: ${payload.rankName} (${payload.rankCode})`,
      contentX,
      618
    );

    const gap = 22;
    const boxW = (contentW - gap * 2) / 3;
    drawMetricBox(
      ctx,
      contentX,
      680,
      boxW,
      154,
      'ESTUDADOS (90D)',
      `${payload.totalStudiedDays90d}d`,
      COLORS.olive
    );
    drawMetricBox(
      ctx,
      contentX + boxW + gap,
      680,
      boxW,
      154,
      'PRATICADOS (90D)',
      `${payload.totalPracticedDays90d}d`,
      COLORS.success
    );
    drawMetricBox(
      ctx,
      contentX + (boxW + gap) * 2,
      680,
      boxW,
      154,
      'COMPLETOS (90D)',
      `${payload.totalBothDays90d}d`,
      COLORS.brassLight
    );

    // 14-day mini strip
    const days = (payload.recentDays ?? []).slice(-14);
    ctx.font = `500 20px ${MONO_FONT}`;
    ctx.fillStyle = COLORS.sand;
    ctx.fillText('ÚLTIMOS 14 DIAS', contentX, 902);

    const slotCount = days.length > 0 ? days.length : 14;
    const cellGap = 12;
    const cellW = (contentW - cellGap * (slotCount - 1)) / slotCount;
    for (let i = 0; i < slotCount; i += 1) {
      const kind: HeatmapActivityKind = days[i]?.activityKind ?? 'empty';
      ctx.fillStyle = activityColor(kind);
      ctx.fillRect(contentX + i * (cellW + cellGap), 926, cellW, 64);
      ctx.strokeStyle = 'rgba(241, 239, 231, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(contentX + i * (cellW + cellGap), 926, cellW, 64);
    }

    // Legend row
    const legend: Array<{ label: string; color: string }> = [
      { label: 'Estudo + Prática', color: COLORS.brassLight },
      { label: 'Praticado', color: COLORS.success },
      { label: 'Estudado', color: COLORS.olive },
      { label: 'Descanso', color: COLORS.sand },
    ];
    let lx = contentX;
    ctx.font = `400 20px ${BODY_FONT}`;
    ctx.textBaseline = 'middle';
    for (const item of legend) {
      ctx.fillStyle = item.color;
      ctx.fillRect(lx, 1024, 20, 20);
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(item.label, lx + 30, 1034);
      lx += 30 + ctx.measureText(item.label).width + 38;
    }
    ctx.textBaseline = 'alphabetic';

    ctx.font = `500 22px ${MONO_FONT}`;
    ctx.fillStyle = COLORS.ivory;
    ctx.fillText(
      `Constância 30d: ${payload.activeLearningDays30d} dia(s) ativos`,
      contentX,
      1112
    );
  } else if (payload.kind === 'goal') {
    const pct = Math.min(
      100,
      Math.round((payload.currentCount / Math.max(1, payload.targetCount)) * 100)
    );
    const badgeW = drawBadge(ctx, payload.scopeLabel.toUpperCase(), contentX, 240, {
      bg: COLORS.navyPanel,
      border: 'rgba(216, 201, 171, 0.4)',
      color: COLORS.sand,
    });
    drawBadge(
      ctx,
      payload.completed ? 'META CONCLUÍDA' : 'EM ANDAMENTO',
      contentX + badgeW + 18,
      240,
      {
        bg: payload.completed
          ? 'rgba(62, 107, 72, 0.28)'
          : 'rgba(168, 138, 82, 0.18)',
        border: payload.completed ? COLORS.success : COLORS.brass,
        color: payload.completed ? '#9AD6A6' : COLORS.brassLight,
      }
    );

    ctx.font = `700 72px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.ivory;
    const titleLines = wrapLines(ctx, payload.title, contentW, 3);
    let ty = 410;
    for (const line of titleLines) {
      ctx.fillText(line, contentX, ty);
      ty += 82;
    }

    ctx.font = `400 32px ${BODY_FONT}`;
    ctx.fillStyle = COLORS.muted;
    const descLines = wrapLines(ctx, payload.description, contentW, 3);
    let dy = ty + 20;
    for (const line of descLines) {
      ctx.fillText(line, contentX, dy);
      dy += 46;
    }

    drawProgressBar(
      ctx,
      contentX,
      740,
      contentW,
      36,
      pct,
      payload.completed ? COLORS.success : COLORS.brassLight
    );

    ctx.font = `700 66px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.ivory;
    ctx.fillText(`${payload.currentCount}/${payload.targetCount}`, contentX, 855);

    ctx.save();
    ctx.font = `700 66px ${DISPLAY_FONT}`;
    ctx.fillStyle = payload.completed ? '#9AD6A6' : COLORS.brassLight;
    ctx.textAlign = 'right';
    ctx.fillText(`${pct}%`, WIDTH - contentX, 855);
    ctx.restore();

    const gap = 24;
    const boxW = (contentW - gap) / 2;
    drawMetricBox(
      ctx,
      contentX,
      920,
      boxW,
      154,
      'RECOMPENSA',
      `+${payload.xpReward} XP`,
      COLORS.brassLight
    );
    drawMetricBox(
      ctx,
      contentX + boxW + gap,
      920,
      boxW,
      154,
      'SEQUÊNCIA ATUAL',
      `${payload.currentStreak}d`,
      COLORS.olive
    );
  } else if (payload.kind === 'achievement') {
    const pct = Math.min(
      100,
      Math.round((payload.current / Math.max(1, payload.target)) * 100)
    );
    drawBadge(
      ctx,
      payload.unlocked
        ? 'CONDECORAÇÃO CONQUISTADA'
        : 'CONDECORAÇÃO EM PROGRESSO',
      contentX,
      240,
      {
        bg: payload.unlocked
          ? 'rgba(62, 107, 72, 0.28)'
          : 'rgba(168, 138, 82, 0.18)',
        border: payload.unlocked ? COLORS.success : COLORS.brass,
        color: payload.unlocked ? '#9AD6A6' : COLORS.brassLight,
      }
    );

    // Tactical medal plaque
    ctx.fillStyle = COLORS.navyPanel;
    ctx.fillRect(contentX, 340, 128, 128);
    ctx.strokeStyle = payload.unlocked ? COLORS.brassLight : 'rgba(216,201,171,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(contentX, 340, 128, 128);
    ctx.fillStyle = payload.unlocked ? COLORS.brassLight : COLORS.sand;
    ctx.beginPath();
    ctx.moveTo(contentX + 64, 366);
    ctx.lineTo(contentX + 98, 404);
    ctx.lineTo(contentX + 64, 442);
    ctx.lineTo(contentX + 30, 404);
    ctx.closePath();
    ctx.fill();

    ctx.font = `700 68px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.ivory;
    const titleLines = wrapLines(ctx, payload.title, contentW, 2);
    let ty = 556;
    for (const line of titleLines) {
      ctx.fillText(line, contentX, ty);
      ty += 78;
    }

    ctx.font = `400 32px ${BODY_FONT}`;
    ctx.fillStyle = COLORS.muted;
    const descLines = wrapLines(ctx, payload.description, contentW, 3);
    let dy = ty + 20;
    for (const line of descLines) {
      ctx.fillText(line, contentX, dy);
      dy += 46;
    }

    drawProgressBar(
      ctx,
      contentX,
      820,
      contentW,
      34,
      pct,
      payload.unlocked ? COLORS.success : COLORS.brassLight
    );

    const gap = 24;
    const boxW = (contentW - gap) / 2;
    drawMetricBox(
      ctx,
      contentX,
      900,
      boxW,
      154,
      'PROGRESSO',
      `${payload.current}/${payload.target}`,
      payload.unlocked ? COLORS.success : COLORS.brassLight
    );
    drawMetricBox(
      ctx,
      contentX + boxW + gap,
      900,
      boxW,
      154,
      'PATENTE ATUAL',
      payload.rankCode,
      COLORS.olive
    );

    if (payload.unlocked && payload.awardedAt) {
      ctx.font = `500 22px ${MONO_FONT}`;
      ctx.fillStyle = COLORS.sand;
      ctx.fillText(
        `Conquistada em ${formatBahiaDateShort(payload.awardedAt)} · ${payload.rankName}`,
        contentX,
        1112
      );
    }
  } else {
    // Rank card
    drawBadge(ctx, 'PATENTE · HIERARQUIA PMBA', contentX, 240, {
      bg: 'rgba(168, 138, 82, 0.16)',
      border: COLORS.brass,
      color: COLORS.brassLight,
    });

    // Shield plaque with rank code
    ctx.fillStyle = COLORS.navyDeep;
    ctx.fillRect(contentX, 340, 290, 150);
    ctx.strokeStyle = COLORS.brassLight;
    ctx.lineWidth = 3;
    ctx.strokeRect(contentX, 340, 290, 150);
    ctx.fillStyle = COLORS.brassLight;
    ctx.fillRect(contentX, 340, 290, 8);

    ctx.font = `700 84px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.brassLight;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(payload.code, contentX + 145, 422);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.font = `500 26px ${MONO_FONT}`;
    ctx.fillStyle = COLORS.sand;
    ctx.fillText(
      `NÍVEL ${payload.level} · ${payload.corps.toUpperCase()}`,
      contentX,
      565
    );

    ctx.font = `700 96px ${DISPLAY_FONT}`;
    ctx.fillStyle = COLORS.ivory;
    const rankLines = wrapLines(ctx, payload.name, contentW, 2);
    let ry = 670;
    for (const line of rankLines) {
      ctx.fillText(line, contentX, ry);
      ry += 104;
    }

    const gap = 24;
    const boxW = (contentW - gap) / 2;
    drawMetricBox(
      ctx,
      contentX,
      860,
      boxW,
      154,
      'XP ACUMULADO',
      `${payload.totalXp}`,
      COLORS.brassLight
    );
    drawMetricBox(
      ctx,
      contentX + boxW + gap,
      860,
      boxW,
      154,
      'SEQUÊNCIA ATUAL',
      `${payload.currentStreak}d`,
      COLORS.olive
    );

    if (payload.nextRankName) {
      ctx.font = `500 24px ${MONO_FONT}`;
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(`Próxima patente: ${payload.nextRankName}`, contentX, 1086);
    }
  }

  // Footer
  ctx.fillStyle = 'rgba(216, 201, 171, 0.25)';
  ctx.fillRect(contentX, 1178, contentW, 2);

  const first = (payload.userName ?? '').trim().split(/\s+/)[0] ?? '';
  ctx.font = `600 22px ${MONO_FONT}`;
  ctx.fillStyle = COLORS.sand;
  ctx.fillText(
    first
      ? `PMBA90 · ${first.toUpperCase()}`
      : 'PMBA90 · 90 DIAS DE PREPARAÇÃO PARA A PMBA',
    contentX,
    1228
  );

  ctx.save();
  ctx.font = `500 22px ${MONO_FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'right';
  ctx.fillText(formatBahiaDateShort(new Date()), WIDTH - contentX, 1228);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Falha ao exportar imagem PNG.'));
    }, 'image/png');
  });

  return { dataUrl, blob };
}
