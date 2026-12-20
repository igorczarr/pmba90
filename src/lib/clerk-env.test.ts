import { describe, expect, it } from 'vitest';
import { getClerkEnvStatus } from './clerk-env';

describe('clerk-env', () => {
  it('allows pk_test keys in local development', () => {
    const status = getClerkEnvStatus({
      NODE_ENV: 'development',
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_example',
      CLERK_SECRET_KEY: 'sk_test_example',
    });

    expect(status.configured).toBe(true);
    expect(status.isProductionKey).toBe(false);
    expect(status.isLocalDevWithProdKey).toBe(false);
    expect(status.canInitializeClerk).toBe(true);
  });

  it('blocks pk_live keys in local development outside Vercel to avoid ERR_CONNECTION_CLOSED', () => {
    const status = getClerkEnvStatus({
      NODE_ENV: 'development',
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_example',
      CLERK_SECRET_KEY: 'sk_live_example',
    });

    expect(status.configured).toBe(true);
    expect(status.isProductionKey).toBe(true);
    expect(status.isLocalDevWithProdKey).toBe(true);
    expect(status.canInitializeClerk).toBe(false);
  });

  it('allows pk_live keys on Vercel production', () => {
    const status = getClerkEnvStatus({
      NODE_ENV: 'production',
      VERCEL: '1',
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_example',
      CLERK_SECRET_KEY: 'sk_live_example',
    });

    expect(status.configured).toBe(true);
    expect(status.isProductionKey).toBe(true);
    expect(status.isLocalDevWithProdKey).toBe(false);
    expect(status.canInitializeClerk).toBe(true);
  });

  it('marks unconfigured when keys are missing', () => {
    const status = getClerkEnvStatus({ NODE_ENV: 'development' });
    expect(status.configured).toBe(false);
    expect(status.canInitializeClerk).toBe(false);
  });
});
