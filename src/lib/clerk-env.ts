export interface ClerkEnvStatus {
  publishableKey: string | undefined;
  secretKey: string | undefined;
  configured: boolean;
  isProductionKey: boolean;
  isLocalDevWithProdKey: boolean;
  canInitializeClerk: boolean;
}

export function getClerkEnvStatus(
  env: Record<string, string | undefined> = process.env
): ClerkEnvStatus {
  const publishableKey = env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() || undefined;
  const secretKey = env.CLERK_SECRET_KEY?.trim() || undefined;
  const configured = Boolean(publishableKey && secretKey);
  const isProductionKey = Boolean(publishableKey?.startsWith('pk_live_'));
  const isLocalDevWithProdKey =
    env.NODE_ENV === 'development' && !env.VERCEL && isProductionKey;

  return {
    publishableKey,
    secretKey,
    configured,
    isProductionKey,
    isLocalDevWithProdKey,
    canInitializeClerk: configured && !isLocalDevWithProdKey,
  };
}
