import 'dotenv/config';
import { config } from 'dotenv';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getDb } from '@/db';
import { importQuestionBundle } from '@/modules/questions/import-service';

config({ path: '.env.local' });

async function main() {
  const fileArg = process.argv[2];
  if (!fileArg) {
    console.error('Uso: npm run questions:import -- <caminho-do-arquivo.json>');
    process.exit(1);
  }

  const resolvedPath = path.resolve(process.cwd(), fileArg);
  const raw = await readFile(resolvedPath, 'utf-8');
  const parsed: unknown = JSON.parse(raw);

  const db = getDb();
  const report = await importQuestionBundle(db, parsed);

  console.log('Importação concluída:', JSON.stringify(report, null, 2));
  if (report.errors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Erro na importação:', err instanceof Error ? err.message : err);
  process.exit(1);
});
