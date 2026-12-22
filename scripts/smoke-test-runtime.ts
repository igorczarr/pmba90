import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { accessGrants, users } from '@/db/schema';
import { generateClaimToken, hashClaimToken } from '@/modules/commerce/crypto-utils';
import { resolveUserAccessGrant } from '@/modules/commerce/entitlement-service';

config({ path: '.env.local' });

const BASE_URL = (process.env.SMOKE_BASE_URL ?? 'http://127.0.0.1:3000').replace(
  /\/+$/,
  ''
);
const WITH_HTTP = process.argv.includes('--with-http');

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function runDatabaseGateChecks(): Promise<void> {
  const db = getDb();
  const suffix = `${Date.now()}-${randomUUID().slice(0, 6)}`;
  const userId = `usr_smoke_${suffix}`;
  const testEmail = `smoke-pmba90-${suffix}@local.test`;
  const grantId = `grt_smoke_${suffix}`;

  try {
    await db.insert(users).values({
      id: userId,
      name: 'Smoke Test PMBA',
      email: testEmail,
      emailVerified: true,
      role: 'candidate',
    });

    const userInput = { id: userId, email: testEmail, role: 'candidate' as const };

    const denied = await resolveUserAccessGrant(db, userInput);
    assert(
      denied.allowed === false && denied.reason === 'none',
      `Esperava bloqueio inicial, recebeu ${JSON.stringify(denied)}`
    );
    console.log('[smoke] 1/4 gate sem licença -> BLOCKED OK');

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 365 * 86_400_000);
    await db.insert(accessGrants).values({
      id: grantId,
      orderId: null,
      grantSource: 'courtesy',
      grantNote: 'smoke-test-runtime',
      userId: null,
      email: testEmail,
      claimTokenHash: hashClaimToken(generateClaimToken()),
      status: 'active',
      grantedAt: now,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    });

    const allowed = await resolveUserAccessGrant(db, userInput, now);
    assert(
      allowed.allowed === true && allowed.reason === 'active_grant',
      `Esperava liberação automática por e-mail, recebeu ${JSON.stringify(allowed)}`
    );
    console.log('[smoke] 2/4 gate com cortesia (auto-claim por e-mail) -> ALLOWED OK');

    await db
      .update(accessGrants)
      .set({ status: 'revoked', revokedAt: now, updatedAt: now })
      .where(eq(accessGrants.id, grantId));

    const revoked = await resolveUserAccessGrant(db, userInput, now);
    assert(
      revoked.allowed === false && revoked.reason === 'none',
      `Esperava bloqueio após revogação, recebeu ${JSON.stringify(revoked)}`
    );
    console.log('[smoke] 3/4 gate após revogação -> BLOCKED OK');
  } finally {
    const deleted = await db
      .delete(users)
      .where(eq(users.email, testEmail))
      .returning({ id: users.id });
    console.log(
      `[smoke] cleanup DB: removido(s) ${deleted.length} usuário(s) sintético(s)`
    );
  }
}

async function runHttpPublicChecks(): Promise<void> {
  const routes = ['/comprar', '/termos', '/privacidade'];
  for (const path of routes) {
    const res = await fetch(`${BASE_URL}${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(8_000),
    });
    assert(res.status === 200, `${path} retornou status=${res.status}`);
  }

  const refRes = await fetch(`${BASE_URL}/r/__smoke_invalid_ref__`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(8_000),
  });
  const location = refRes.headers.get('location') ?? '';
  assert(
    refRes.status === 307 && location.includes('/comprar'),
    `/r/[code] inválido retornou status=${refRes.status} location=${location}`
  );

  const whRes = await fetch(`${BASE_URL}/api/webhooks/asaas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'PAYMENT_RECEIVED' }),
    redirect: 'manual',
    signal: AbortSignal.timeout(8_000),
  });
  const whBody = (await whRes.json().catch(() => ({}))) as {
    error?: { code?: string };
  };
  assert(
    whRes.status === 401 && whBody.error?.code === 'UNAUTHORIZED',
    `webhook Asaas sem token retornou status=${whRes.status} body=${JSON.stringify(whBody)}`
  );

  const apiRes = await fetch(`${BASE_URL}/api/v1/analytics/overview`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(8_000),
  });
  assert(
    apiRes.status === 401,
    `/api/v1/analytics/overview sem sessão retornou status=${apiRes.status}`
  );

  console.log('[smoke] 4/4 rotas públicas, /r/[code], webhook Asaas e API 401 OK');
}

async function main() {
  console.log(`[smoke] BASE_URL=${BASE_URL} withHttp=${WITH_HTTP}`);
  await runDatabaseGateChecks();
  if (WITH_HTTP) {
    await runHttpPublicChecks();
  } else {
    console.log(
      '[smoke] 4/4 HTTP público ignorado (passe --with-http com servidor ativo)'
    );
  }
  console.log('[smoke] SUCESSO TOTAL');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[smoke] FALHOU:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
