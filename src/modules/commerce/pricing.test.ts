import { describe, expect, it } from 'vitest';
import {
  ACCESS_DURATION_DAYS,
  COMMISSION_HOLD_DAYS,
  DIRECT_PRICE_CENTS,
  REFERRAL_DISCOUNT_CENTS,
  REFERRAL_PRICE_CENTS,
  calculateCommissionCents,
  calculateOrderPricing,
  computeAccessExpiresAt,
  computeCommissionMaturesAt,
  formatCentsBRL,
  formatCpfMask,
  isValidBrazilianCpf,
  normalizeEmail,
} from './pricing';
import { generateClaimToken, hashClaimToken, hashWithSalt } from './crypto-utils';

describe('commerce pricing & domain helpers', () => {
  it('aplica preco direto (R$ 115) sem indicacao e R$ 95 com indicacao valida', () => {
    expect(calculateOrderPricing(false)).toEqual({
      listPriceCents: DIRECT_PRICE_CENTS,
      discountCents: 0,
      amountCents: 11500,
    });
    expect(calculateOrderPricing(true)).toEqual({
      listPriceCents: 11500,
      discountCents: REFERRAL_DISCOUNT_CENTS,
      amountCents: REFERRAL_PRICE_CENTS,
    });
  });

  it('calcula comissao de 35% sobre R$ 95 (R$ 33,25) e 3 vendas pagam o app', () => {
    const comm = calculateCommissionCents(REFERRAL_PRICE_CENTS);
    expect(comm).toBe(3325);
    expect(comm * 3).toBeGreaterThanOrEqual(REFERRAL_PRICE_CENTS);
  });

  it('calcula expiracao de acesso (+365d) e carencia CDC (+8d)', () => {
    const base = new Date('2026-12-22T12:00:00.000Z');
    const exp = computeAccessExpiresAt(base);
    const mat = computeCommissionMaturesAt(base);
    expect(Math.round((exp.getTime() - base.getTime()) / 86_400_000)).toBe(
      ACCESS_DURATION_DAYS
    );
    expect(Math.round((mat.getTime() - base.getTime()) / 86_400_000)).toBe(
      COMMISSION_HOLD_DAYS
    );
  });

  it('valida CPF corretamente e rejeita sequencias invalidas', () => {
    expect(isValidBrazilianCpf('52998224725')).toBe(true);
    expect(isValidBrazilianCpf('529.982.247-25')).toBe(true);
    expect(isValidBrazilianCpf('11111111111')).toBe(false);
    expect(isValidBrazilianCpf('52998224720')).toBe(false);
    expect(isValidBrazilianCpf('123')).toBe(false);
    expect(formatCpfMask('52998224725')).toBe('529.982.247-25');
  });

  it('normaliza email, formata BRL e gera hashes deterministicos', () => {
    expect(normalizeEmail('  Aluno@Gmail.COM ')).toBe('aluno@gmail.com');
    expect(formatCentsBRL(9500)).toContain('95,00');
    const t = generateClaimToken();
    expect(t.length).toBeGreaterThanOrEqual(24);
    expect(hashClaimToken(t)).toBe(hashClaimToken(` ${t} `));
    expect(hashWithSalt('52998224725', 's1')).not.toBe(
      hashWithSalt('52998224725', 's2')
    );
  });
});
