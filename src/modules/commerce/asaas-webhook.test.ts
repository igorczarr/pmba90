import { afterEach, describe, expect, it } from 'vitest';
import { verifyAsaasWebhookToken } from './asaas-client';
import {
  asaasWebhookPayloadSchema,
  resolveWebhookTransition,
} from './order-service';

describe('asaas webhook security & transitions', () => {
  const originalToken = process.env.ASAAS_WEBHOOK_TOKEN;

  afterEach(() => {
    if (originalToken === undefined) {
      delete process.env.ASAAS_WEBHOOK_TOKEN;
    } else {
      process.env.ASAAS_WEBHOOK_TOKEN = originalToken;
    }
  });

  it('valida token em tempo constante e rejeita ausente/errado/tamanho diferente', () => {
    process.env.ASAAS_WEBHOOK_TOKEN = 'whsec_test_123456';
    expect(verifyAsaasWebhookToken('whsec_test_123456')).toBe(true);
    expect(verifyAsaasWebhookToken(' whsec_test_123456 ')).toBe(true);
    expect(verifyAsaasWebhookToken('whsec_test_000000')).toBe(false);
    expect(verifyAsaasWebhookToken('short')).toBe(false);
    expect(verifyAsaasWebhookToken(null)).toBe(false);

    delete process.env.ASAAS_WEBHOOK_TOKEN;
    expect(verifyAsaasWebhookToken('whsec_test_123456')).toBe(false);
  });

  it('mapeia eventos Asaas para transicoes corretas', () => {
    expect(resolveWebhookTransition('PAYMENT_RECEIVED')).toBe('paid');
    expect(resolveWebhookTransition('PAYMENT_CONFIRMED')).toBe('paid');
    expect(resolveWebhookTransition('PAYMENT_REFUNDED')).toBe('refunded');
    expect(resolveWebhookTransition('PAYMENT_CHARGEBACK_REQUESTED')).toBe('chargeback');
    expect(resolveWebhookTransition('PAYMENT_DELETED')).toBe('canceled');
    expect(resolveWebhookTransition('PAYMENT_CREATED')).toBe('ignore');
  });

  it('valida shape do payload webhook Asaas', () => {
    const parsed = asaasWebhookPayloadSchema.safeParse({
      id: 'evt_001',
      event: 'PAYMENT_RECEIVED',
      payment: {
        id: 'pay_123',
        externalReference: 'ord_abc',
        netValue: 93.01,
        status: 'RECEIVED',
      },
    });
    expect(parsed.success).toBe(true);
  });
});
