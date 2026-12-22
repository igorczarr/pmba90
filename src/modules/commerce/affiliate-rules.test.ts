import { describe, expect, it } from 'vitest';
import {
  buildDefaultAffiliateCode,
  buildWhatsAppReferralText,
  computeAffiliateBalances,
  maskBuyerName,
  maskPixKey,
  sanitizeAffiliateCode,
  validateAffiliateCode,
  validatePixKey,
} from './affiliate-rules';

describe('affiliate-rules', () => {
  it('sanitiza e valida codigos de indicacao e bloqueia reservados', () => {
    expect(sanitizeAffiliateCode('João PMBA!')).toBe('joao-pmba');
    expect(validateAffiliateCode('igor-90')).toEqual({ ok: true, code: 'igor-90' });
    expect(validateAffiliateCode('ab').ok).toBe(false);
    expect(validateAffiliateCode('admin').ok).toBe(false);
    expect(validateAffiliateCode('comprar').ok).toBe(false);
    expect(buildDefaultAffiliateCode('Ágata Silva', '9f1a')).toBe('agata-9f1a');
  });

  it('valida os 5 tipos de chave Pix', () => {
    expect(validatePixKey('cpf', '529.982.247-25')).toEqual({
      ok: true,
      normalized: '52998224725',
    });
    expect(validatePixKey('cpf', '11111111111').ok).toBe(false);
    expect(validatePixKey('cnpj', '12.345.678/0001-95')).toEqual({
      ok: true,
      normalized: '12345678000195',
    });
    expect(validatePixKey('email', '  User@Gmail.COM ')).toEqual({
      ok: true,
      normalized: 'user@gmail.com',
    });
    expect(validatePixKey('phone', '(71) 99999-8888')).toEqual({
      ok: true,
      normalized: '71999998888',
    });
    expect(
      validatePixKey('random', '550e8400-e29b-41d4-a716-446655440000').ok
    ).toBe(true);
    expect(validatePixKey('random', 'curta').ok).toBe(false);
  });

  it('mascara nome do comprador e chave Pix para privacidade', () => {
    expect(maskBuyerName('João Silva Santos')).toBe('João S.');
    expect(maskBuyerName('Maria')).toBe('Maria');
    expect(maskPixKey('52998224725')).toBe('529••••725');
    expect(maskPixKey('12345')).toBe('••••');
  });

  it('calcula saldos com carencia D+8, promocao automatica, saque aberto e meta de 3 vendas', () => {
    const now = new Date('2026-12-22T12:00:00.000Z');
    const past = new Date('2026-12-10T12:00:00.000Z');
    const future = new Date('2026-12-28T12:00:00.000Z');

    const balances = computeAffiliateBalances(
      [
        { status: 'pending', commissionCents: 3325, maturesAt: future, payoutId: null },
        { status: 'pending', commissionCents: 3325, maturesAt: past, payoutId: null },
        { status: 'available', commissionCents: 3325, maturesAt: past, payoutId: 'pay_1' },
        { status: 'paid', commissionCents: 3325, maturesAt: past, payoutId: 'pay_0' },
        { status: 'reversed', commissionCents: 3325, maturesAt: past, payoutId: null },
      ],
      now
    );

    expect(balances).toEqual({
      pendingCents: 3325,
      availableCents: 3325,
      requestedCents: 3325,
      paidCents: 3325,
      reversedCents: 3325,
      confirmedSalesCount: 4,
      freeAppTarget: 3,
      freeAppRemaining: 0,
    });
  });

  it('gera mensagem pronta para WhatsApp destacando desconto e link', () => {
    const msg = buildWhatsAppReferralText('https://pmba90.com.br/r/igor-90');
    expect(msg).toContain('R$ 95');
    expect(msg).toContain('R$ 115');
    expect(msg).toContain('https://pmba90.com.br/r/igor-90');
  });
});
