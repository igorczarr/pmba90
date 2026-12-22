import { randomUUID } from 'node:crypto';
import { config } from 'dotenv';
import { and, eq, gt, isNull, or } from 'drizzle-orm';
import { getDb } from '@/db';
import { accessGrants, users } from '@/db/schema';
import { generateClaimToken, hashClaimToken } from '@/modules/commerce/crypto-utils';
import { normalizeEmail } from '@/modules/commerce/pricing';

config({ path: '.env.local' });

function parseArg(flag: string): string | null {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  return process.argv[idx + 1] ?? null;
}

function parseEmails(raw: string | null): string[] {
  if (!raw) return [];
  const unique = new Set<string>();
  for (const part of raw.split(',')) {
    const email = normalizeEmail(part);
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      unique.add(email);
    }
  }
  return Array.from(unique);
}

async function main() {
  const emails = parseEmails(parseArg('--emails'));
  const daysRaw = Number(parseArg('--days') ?? '365');
  const note = (parseArg('--note') ?? 'beta-courtesy').trim().slice(0, 120);
  const dryRun = process.argv.includes('--dry-run');

  if (emails.length === 0) {
    throw new Error(
      'Informe ao menos um e-mail válido: npx tsx scripts/grant-courtesy-access.ts --emails "a@gmail.com,b@gmail.com" --days 365 --note "beta" [--dry-run]'
    );
  }
  if (!Number.isInteger(daysRaw) || daysRaw < 1 || daysRaw > 1825) {
    throw new Error('Parâmetro --days deve ser inteiro entre 1 e 1825.');
  }

  const db = getDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + daysRaw * 86_400_000);

  console.log(
    `[courtesy] emails=${emails.length} days=${daysRaw} note="${note}" dryRun=${dryRun}`
  );

  let created = 0;
  let skipped = 0;

  for (const email of emails) {
    const [existingGrant] = await db
      .select({
        id: accessGrants.id,
        expiresAt: accessGrants.expiresAt,
        grantSource: accessGrants.grantSource,
      })
      .from(accessGrants)
      .where(
        and(
          eq(accessGrants.email, email),
          eq(accessGrants.status, 'active'),
          or(isNull(accessGrants.expiresAt), gt(accessGrants.expiresAt, now))
        )
      )
      .limit(1);

    if (existingGrant) {
      skipped += 1;
      console.log(
        `[courtesy] SKIP ${email} -> já possui licença ativa (${existingGrant.grantSource}, exp=${existingGrant.expiresAt?.toISOString() ?? 'sem-prazo'})`
      );
      continue;
    }

    const [matchedUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (dryRun) {
      created += 1;
      console.log(
        `[courtesy] DRY-RUN ${email} -> criaria cortesia até ${expiresAt.toISOString()} (contaExistente=${Boolean(matchedUser)})`
      );
      continue;
    }

    const claimTokenHash = hashClaimToken(generateClaimToken());
    await db.insert(accessGrants).values({
      id: `grt_${randomUUID().replaceAll('-', '')}`,
      orderId: null,
      grantSource: 'courtesy',
      grantNote: note,
      userId: matchedUser?.id ?? null,
      email,
      claimTokenHash,
      status: 'active',
      grantedAt: now,
      expiresAt,
      claimedAt: matchedUser ? now : null,
      createdAt: now,
      updatedAt: now,
    });

    created += 1;
    console.log(
      `[courtesy] CREATED ${email} -> cortesia ativa até ${expiresAt.toISOString()} (contaVinculada=${Boolean(matchedUser)})`
    );
  }

  console.log(`[courtesy] concluído: criados=${created}, ignorados=${skipped}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[courtesy] FALHOU:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
