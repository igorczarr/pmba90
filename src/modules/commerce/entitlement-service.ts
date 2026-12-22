import { and, eq, gt, isNull, or } from 'drizzle-orm';
import type { Database } from '@/db';
import { accessGrants } from '@/db/schema';
import { hashClaimToken } from './crypto-utils';
import { normalizeEmail } from './pricing';

export interface AccessCheckUser {
  id: string;
  email: string;
  role: 'candidate' | 'admin' | 'reviewer';
}

export interface AccessResolution {
  allowed: boolean;
  reason: 'staff' | 'active_grant' | 'none';
  grantId?: string;
  expiresAt?: string | null;
}

export interface ClaimGrantResult {
  ok: boolean;
  reason?: 'invalid_token' | 'revoked_or_expired' | 'already_claimed';
  grantId?: string;
  expiresAt?: string | null;
}

export async function resolveUserAccessGrant(
  db: Database,
  user: AccessCheckUser,
  now: Date = new Date()
): Promise<AccessResolution> {
  if (user.role === 'admin' || user.role === 'reviewer') {
    return { allowed: true, reason: 'staff' };
  }

  const [ownedGrant] = await db
    .select({
      id: accessGrants.id,
      expiresAt: accessGrants.expiresAt,
    })
    .from(accessGrants)
    .where(
      and(
        eq(accessGrants.userId, user.id),
        eq(accessGrants.status, 'active'),
        or(isNull(accessGrants.expiresAt), gt(accessGrants.expiresAt, now))
      )
    )
    .limit(1);

  if (ownedGrant) {
    return {
      allowed: true,
      reason: 'active_grant',
      grantId: ownedGrant.id,
      expiresAt: ownedGrant.expiresAt?.toISOString() ?? null,
    };
  }

  const normalized = normalizeEmail(user.email);
  const [emailGrant] = await db
    .select({
      id: accessGrants.id,
      expiresAt: accessGrants.expiresAt,
    })
    .from(accessGrants)
    .where(
      and(
        eq(accessGrants.email, normalized),
        isNull(accessGrants.userId),
        eq(accessGrants.status, 'active'),
        or(isNull(accessGrants.expiresAt), gt(accessGrants.expiresAt, now))
      )
    )
    .limit(1);

  if (!emailGrant) {
    return { allowed: false, reason: 'none' };
  }

  await db
    .update(accessGrants)
    .set({
      userId: user.id,
      claimedAt: now,
      updatedAt: now,
    })
    .where(eq(accessGrants.id, emailGrant.id));

  return {
    allowed: true,
    reason: 'active_grant',
    grantId: emailGrant.id,
    expiresAt: emailGrant.expiresAt?.toISOString() ?? null,
  };
}

export async function claimAccessGrantByToken(
  db: Database,
  user: AccessCheckUser,
  rawToken: string,
  now: Date = new Date()
): Promise<ClaimGrantResult> {
  const token = rawToken.trim();
  if (token.length < 16) {
    return { ok: false, reason: 'invalid_token' };
  }

  const tokenHash = hashClaimToken(token);
  const [grant] = await db
    .select({
      id: accessGrants.id,
      userId: accessGrants.userId,
      status: accessGrants.status,
      expiresAt: accessGrants.expiresAt,
    })
    .from(accessGrants)
    .where(eq(accessGrants.claimTokenHash, tokenHash))
    .limit(1);

  if (!grant) {
    return { ok: false, reason: 'invalid_token' };
  }

  if (
    grant.status !== 'active' ||
    (grant.expiresAt !== null && grant.expiresAt <= now)
  ) {
    return { ok: false, reason: 'revoked_or_expired' };
  }

  if (grant.userId !== null && grant.userId !== user.id) {
    return { ok: false, reason: 'already_claimed' };
  }

  if (grant.userId === null) {
    await db
      .update(accessGrants)
      .set({
        userId: user.id,
        claimedAt: now,
        updatedAt: now,
      })
      .where(eq(accessGrants.id, grant.id));
  }

  return {
    ok: true,
    grantId: grant.id,
    expiresAt: grant.expiresAt?.toISOString() ?? null,
  };
}
