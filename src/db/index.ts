import { Pool, neon } from '@neondatabase/serverless';
import { drizzle as drizzleHttp, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePool, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

export type Database = NeonHttpDatabase<typeof schema>;
export type TransactionDatabase = NeonDatabase<typeof schema>;

let cachedHttpDb: Database | null = null;
let cachedPool: Pool | null = null;

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url || url.trim().length === 0) {
    throw new Error(
      'DATABASE_URL não configurada. Defina DATABASE_URL no .env.local com a connection string do Neon.'
    );
  }
  return url;
}

export function getDb(): Database {
  if (cachedHttpDb) return cachedHttpDb;
  const sql = neon(getDatabaseUrl());
  cachedHttpDb = drizzleHttp(sql, { schema });
  return cachedHttpDb;
}

export function getTransactionalDb(): TransactionDatabase {
  if (!cachedPool) {
    cachedPool = new Pool({ connectionString: getDatabaseUrl() });
  }
  return drizzlePool(cachedPool, { schema });
}
