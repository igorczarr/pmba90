import { ClaimAccessClient } from '@/components/commerce/claim-access-client';
import { getSessionUser } from '@/lib/auth-guards';

export const dynamic = 'force-dynamic';

export default async function AtivarPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const user = process.env.DATABASE_URL ? await getSessionUser() : null;

  return (
    <ClaimAccessClient
      initialToken={params.token?.trim() ?? ''}
      isAuthenticated={Boolean(user)}
      userEmail={user?.email ?? null}
    />
  );
}
