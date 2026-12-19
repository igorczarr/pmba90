import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import * as schema from '@/db/schema';
import { resolveAuthBaseUrl, resolveTrustedOrigins } from './auth-origins';

function createAuth() {
  const db = getDb();

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: resolveAuthBaseUrl(process.env),
    trustedOrigins: (request) => resolveTrustedOrigins(process.env, request),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: false,
          defaultValue: 'candidate',
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const existingAdmin = await db
              .select({ id: schema.users.id })
              .from(schema.users)
              .where(eq(schema.users.role, 'admin'))
              .limit(1);

            if (existingAdmin.length === 0) {
              return {
                data: {
                  ...user,
                  role: 'admin',
                },
              };
            }

            return { data: user };
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;
let cachedAuth: AuthInstance | null = null;

export function getAuth(): AuthInstance {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}
