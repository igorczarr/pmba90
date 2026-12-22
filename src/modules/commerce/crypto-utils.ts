import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function hashWithSalt(value: string, salt?: string): string {
  const resolvedSalt = salt ?? process.env.COMMERCE_PII_SALT ?? 'pmba90-dev-salt';
  return createHash('sha256')
    .update(`${resolvedSalt}:${value}`, 'utf8')
    .digest('hex');
}

export function hashClaimToken(rawToken: string): string {
  return createHash('sha256').update(rawToken.trim(), 'utf8').digest('hex');
}

export function generateClaimToken(): string {
  return randomBytes(24).toString('base64url');
}

export function safeTokenEquals(expected: string, received: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
