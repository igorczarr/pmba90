import { auth, currentUser } from '@clerk/nextjs/server';
import { eq, or } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { resolveUserAccessGrant } from '@/modules/commerce/entitlement-service';
import { getClerkEnvStatus } from './clerk-env';
import { upsertUserFromClerkProfile } from './clerk-user-sync';

export type UserRole = 'candidate' | 'admin' | 'reviewer';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
}

export class AuthError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  if (!getClerkEnvStatus().canInitializeClerk) {
    return null;
  }

  try {
    const { userId } = await auth();
    if (!userId) {
      return null;
    }

    const db = getDb();
    const [dbUser] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        role: users.role,
      })
      .from(users)
      .where(or(eq(users.clerkId, userId), eq(users.id, userId)))
      .limit(1);

    if (dbUser) {
      return {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        image: dbUser.image ?? null,
        role: dbUser.role,
      };
    }

    // JIT fallback when a user logs in before the Clerk webhook arrives.
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return null;
    }

    const primaryEmail =
      clerkUser.emailAddresses.find(
        (entry) => entry.id === clerkUser.primaryEmailAddressId
      ) ?? clerkUser.emailAddresses[0];
    const email = primaryEmail?.emailAddress ?? `${clerkUser.id}@clerk.local`;
    const fullName = [clerkUser.firstName, clerkUser.lastName]
      .map((part) => part?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    const name =
      fullName ||
      clerkUser.username?.trim() ||
      email.split('@')[0]?.trim() ||
      'Candidato PMBA';

    return await upsertUserFromClerkProfile(db, {
      clerkId: clerkUser.id,
      email,
      emailVerified: primaryEmail?.verification?.status === 'verified',
      name,
      image: clerkUser.imageUrl ?? null,
    });
  } catch {
    return null;
  }
}

export async function requireAuthenticatedSession(): Promise<AuthenticatedUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError(401, 'UNAUTHORIZED', 'Autenticação obrigatória.');
  }
  return user;
}

export async function requireSession(): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedSession();
  const access = await resolveUserAccessGrant(getDb(), user);
  if (!access.allowed) {
    throw new AuthError(
      402,
      'ACCESS_REQUIRED',
      'Licença PMBA90 ativa necessária para acessar este recurso.'
    );
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireSession();
  if (user.role !== 'admin' && user.role !== 'reviewer') {
    throw new AuthError(
      403,
      'FORBIDDEN',
      'Permissão administrativa necessária para esta operação.'
    );
  }
  return user;
}

export function apiErrorResponse(err: unknown): NextResponse {
  if (err instanceof AuthError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message } },
      { status: err.status }
    );
  }
  const message =
    err instanceof Error ? err.message : 'Erro interno inesperado.';
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message } },
    { status: 500 }
  );
}
