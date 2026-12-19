import { describe, expect, it } from 'vitest';
import {
  MAX_AVATAR_DATA_URL_LENGTH,
  updateUserAccountSchema,
} from './profile-schema';

describe('updateUserAccountSchema', () => {
  it('aceita nome válido com image nula, vazia ou HTTPS', () => {
    expect(
      updateUserAccountSchema.parse({ name: '  Igor Silva  ', image: null })
    ).toEqual({ name: 'Igor Silva', image: null });

    expect(
      updateUserAccountSchema.parse({ name: 'Igor', image: '' })
    ).toEqual({ name: 'Igor', image: null });

    expect(
      updateUserAccountSchema.parse({
        name: 'Igor Silva',
        image: 'https://example.com/avatar.webp',
      })
    ).toEqual({
      name: 'Igor Silva',
      image: 'https://example.com/avatar.webp',
    });
  });

  it('aceita data URL PNG/WebP/JPEG válida dentro do limite', () => {
    const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    expect(
      updateUserAccountSchema.safeParse({ name: 'Igor', image: validPng })
        .success
    ).toBe(true);
  });

  it('rejeita nome curto, javascript:, http:, SVG e data URL acima do limite', () => {
    expect(
      updateUserAccountSchema.safeParse({ name: 'A', image: null }).success
    ).toBe(false);

    expect(
      updateUserAccountSchema.safeParse({
        name: 'Igor',
        image: 'javascript:alert(1)',
      }).success
    ).toBe(false);

    expect(
      updateUserAccountSchema.safeParse({
        name: 'Igor',
        image: 'http://example.com/a.png',
      }).success
    ).toBe(false);

    expect(
      updateUserAccountSchema.safeParse({
        name: 'Igor',
        image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      }).success
    ).toBe(false);

    const oversized = `data:image/png;base64,${'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH)}`;
    expect(
      updateUserAccountSchema.safeParse({ name: 'Igor', image: oversized })
        .success
    ).toBe(false);
  });
});
