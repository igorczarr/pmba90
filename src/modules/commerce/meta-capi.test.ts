import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildMetaCapiPurchasePayload,
  sendMetaCapiPurchase,
} from './meta-capi';

describe('meta-capi', () => {
  const originalPixel = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const originalToken = process.env.META_CAPI_ACCESS_TOKEN;

  afterEach(() => {
    if (originalPixel === undefined) {
      delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
    } else {
      process.env.NEXT_PUBLIC_META_PIXEL_ID = originalPixel;
    }
    if (originalToken === undefined) {
      delete process.env.META_CAPI_ACCESS_TOKEN;
    } else {
      process.env.META_CAPI_ACCESS_TOKEN = originalToken;
    }
  });

  it('normaliza e-mail com SHA-256, usa event_id = orderId e inclui fbp/fbc quando informados', () => {
    const payload = buildMetaCapiPurchasePayload({
      orderId: 'ord_abc123',
      email: '  Aluno.PMBA@Gmail.com ',
      amountCents: 9500,
      eventSourceUrl: 'https://pmba90.com.br/comprar',
      fbp: 'fb.1.1700000000.12345',
      fbc: 'fb.1.1700000000.AbCdEf',
      eventTime: 1700000100,
    });

    const expectedHash = createHash('sha256')
      .update('aluno.pmba@gmail.com', 'utf8')
      .digest('hex');

    const event = payload.data[0]!;
    expect(event.event_name).toBe('Purchase');
    expect(event.event_id).toBe('ord_abc123');
    expect(event.event_time).toBe(1700000100);
    expect(event.user_data).toEqual({
      em: [expectedHash],
      fbp: 'fb.1.1700000000.12345',
      fbc: 'fb.1.1700000000.AbCdEf',
    });
    expect(event.custom_data).toEqual({ currency: 'BRL', value: 95 });
  });

  it('omite fbp e fbc quando vazios ou nulos', () => {
    const payload = buildMetaCapiPurchasePayload({
      orderId: 'ord_no_cookies',
      email: 'direto@pmba90.com.br',
      amountCents: 11500,
      eventSourceUrl: 'https://pmba90.com.br/comprar',
      fbp: null,
      fbc: '   ',
      eventTime: 1700000200,
    });

    const event = payload.data[0]!;
    expect('fbp' in event.user_data).toBe(false);
    expect('fbc' in event.user_data).toBe(false);
    expect(event.custom_data.value).toBe(115);
  });

  it('retorna META_CAPI_NOT_CONFIGURED sem credenciais no ambiente', async () => {
    delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
    delete process.env.META_CAPI_ACCESS_TOKEN;

    const result = await sendMetaCapiPurchase({
      orderId: 'ord_test',
      email: 'teste@pmba90.com.br',
      amountCents: 9500,
      eventSourceUrl: 'https://pmba90.com.br/comprar',
    });

    expect(result).toEqual({ sent: false, reason: 'META_CAPI_NOT_CONFIGURED' });
  });
});
