import { describe, expect, it } from 'vitest';
import { buildShareCardText } from './share-card-text';

describe('buildShareCardText', () => {
  it('gera texto, filename e URL WhatsApp para streak', () => {
    const out = buildShareCardText({
      kind: 'streak',
      userName: 'Igor César',
      currentStreak: 12,
      longestStreak: 18,
      totalStudiedDays90d: 20,
      totalPracticedDays90d: 25,
      totalBothDays90d: 14,
      activeLearningDays30d: 19,
      todayStudied: true,
      todayPracticed: true,
      rankName: 'Soldado',
      rankCode: 'SD',
    });

    expect(out.filename).toBe('pmba90-streak-12d.png');
    expect(out.title).toContain('12d');
    expect(out.text).toContain('PMBA90 · Sequência de 12 dia(s) — Igor');
    expect(out.text).toContain('20d estudados');
    expect(out.text).toContain('25d praticados');
    expect(out.text).toContain('14d completos');
    expect(out.text).toContain('estudo concluído + prática concluída');
    expect(out.whatsappUrl.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(out.whatsappUrl.split('?text=')[1] ?? '')).toBe(
      out.text
    );
  });

  it('sanitiza filename e calcula percentual para meta', () => {
    const out = buildShareCardText({
      kind: 'goal',
      scopeLabel: 'Semanal',
      title: 'Revisão & Domínio (Ação!)',
      description: 'Fechar 30 questões inéditas sem chute.',
      currentCount: 15,
      targetCount: 30,
      xpReward: 120,
      completed: false,
      currentStreak: 5,
    });

    expect(out.filename).toBe('pmba90-meta-revisao-dominio-acao.png');
    expect(out.text).toContain('Meta em andamento (Semanal)');
    expect(out.text).toContain('15/30 (50%)');
    expect(out.text).toContain('+120 XP');
  });

  it('gera texto fiel para condecoração conquistada', () => {
    const out = buildShareCardText({
      kind: 'achievement',
      userName: 'Maria Silva',
      title: 'Constância de 7 dias',
      description: 'Manteve 7 dias consecutivos de preparação.',
      category: 'consistencia',
      current: 7,
      target: 7,
      unlocked: true,
      awardedAt: '2026-12-19T15:00:00Z',
      rankName: 'Cabo',
      rankCode: 'CB',
    });

    expect(out.filename).toBe('pmba90-conquista-constancia-de-7-dias.png');
    expect(out.text).toContain('Condecoração conquistada — Maria');
    expect(out.text).toContain('19/12/2026');
    expect(out.text).toContain('Cabo (CB)');
  });

  it('gera texto objetivo para patente atual', () => {
    const out = buildShareCardText({
      kind: 'rank',
      level: 5,
      code: '1º SGT',
      name: '1º Sargento',
      corps: 'Praças Especiais',
      totalXp: 4200,
      currentStreak: 9,
      nextRankName: 'Subtenente',
    });

    expect(out.filename).toBe('pmba90-patente-1-sgt.png');
    expect(out.text).toContain('1º Sargento (1º SGT)');
    expect(out.text).toContain('4200 XP');
    expect(out.text).toContain('Próxima: Subtenente');
  });

  it('anexa link de afiliado no texto e no whatsappUrl quando informado', () => {
    const out = buildShareCardText(
      {
        kind: 'rank',
        level: 3,
        code: 'SD',
        name: 'Soldado',
        corps: 'Praças',
        totalXp: 500,
        currentStreak: 4,
      },
      { referralUrl: 'https://pmba90.com.br/r/igor-90' }
    );

    expect(out.text).toContain('https://pmba90.com.br/r/igor-90');
    expect(out.text).toContain('R$ 20 de desconto');
    expect(decodeURIComponent(out.whatsappUrl.split('?text=')[1] ?? '')).toBe(
      out.text
    );
  });
});
