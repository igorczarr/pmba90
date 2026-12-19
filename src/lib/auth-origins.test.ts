import { describe, expect, it } from 'vitest';
import {
  normalizeOrigin,
  resolveAuthBaseUrl,
  resolveRequestServerOrigin,
  resolveTrustedOrigins,
} from './auth-origins';

describe('auth-origins', () => {
  it('normalizes origins with and without explicit protocol', () => {
    expect(normalizeOrigin('pmba90-preview.vercel.app')).toBe(
      'https://pmba90-preview.vercel.app'
    );
    expect(normalizeOrigin('https://pmba90.com.br/login?next=/')).toBe(
      'https://pmba90.com.br'
    );
    expect(normalizeOrigin('http://localhost:3000/')).toBe(
      'http://localhost:3000'
    );
    expect(normalizeOrigin('')).toBeNull();
    expect(normalizeOrigin('   ')).toBeNull();
  });

  it('falls back to VERCEL_PROJECT_PRODUCTION_URL and VERCEL_URL instead of localhost in production', () => {
    expect(
      resolveAuthBaseUrl({
        NODE_ENV: 'production',
        VERCEL_ENV: 'production',
        VERCEL_PROJECT_PRODUCTION_URL: 'pmba90.vercel.app',
        VERCEL_URL: 'pmba90-abc123.vercel.app',
      })
    ).toBe('https://pmba90.vercel.app');

    expect(
      resolveAuthBaseUrl({
        NODE_ENV: 'production',
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'pmba90-git-feat.vercel.app',
      })
    ).toBe('https://pmba90-git-feat.vercel.app');

    expect(
      resolveAuthBaseUrl({
        NODE_ENV: 'production',
      })
    ).toBeUndefined();

    expect(
      resolveAuthBaseUrl({
        NODE_ENV: 'development',
      })
    ).toBe('http://localhost:3000');
  });

  it('trusts same-host forwarded origin without trusting a spoofed client Origin header', () => {
    const req = new Request('http://internal:3000/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        'x-forwarded-host': 'pmba90-preview.vercel.app, proxy.internal',
        'x-forwarded-proto': 'https',
        origin: 'https://evil.example',
      },
    });

    expect(resolveRequestServerOrigin(req)).toBe(
      'https://pmba90-preview.vercel.app'
    );

    const trusted = resolveTrustedOrigins({ NODE_ENV: 'production' }, req);
    expect(trusted).toContain('https://pmba90-preview.vercel.app');
    expect(trusted).not.toContain('https://evil.example');
    expect(trusted).not.toContain('http://localhost:3000');
  });

  it('merges comma-separated BETTER_AUTH_TRUSTED_ORIGINS entries', () => {
    const trusted = resolveTrustedOrigins({
      NODE_ENV: 'production',
      BETTER_AUTH_URL: 'https://pmba90.vercel.app',
      BETTER_AUTH_TRUSTED_ORIGINS:
        'https://app.pmba90.com.br, staging.pmba90.com.br , https://app.pmba90.com.br',
    });

    expect(trusted).toEqual([
      'https://pmba90.vercel.app',
      'https://app.pmba90.com.br',
      'https://staging.pmba90.com.br',
    ]);
  });
});
