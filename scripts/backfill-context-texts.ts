import { config } from 'dotenv';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { questionVersions, questions } from '@/db/schema';

config({ path: '.env.local' });

const FILES = [
  'fcc-2023.json',
  'ibfc-2020.json',
  'ibfc-2017.json',
  'simulado-2017.json',
  'simulado-2019.json',
];

interface ExtractedQuestion {
  externalCode: string;
  contextText?: string;
}

interface ExtractedBundle {
  questions: ExtractedQuestion[];
}

async function main() {
  const db = getDb();
  const dir = path.resolve(process.cwd(), 'data/extracted');
  let totalUpdated = 0;

  for (const file of FILES) {
    const raw = await readFile(path.join(dir, file), 'utf-8');
    const bundle = JSON.parse(raw) as ExtractedBundle;
    let fileUpdated = 0;

    for (const q of bundle.questions) {
      if (!q.contextText || q.contextText.trim().length === 0) continue;

      const [qRow] = await db
        .select({ id: questions.id })
        .from(questions)
        .where(eq(questions.externalCode, q.externalCode))
        .limit(1);

      if (!qRow) continue;

      const updated = await db
        .update(questionVersions)
        .set({ contextText: q.contextText.trim() })
        .where(
          and(
            eq(questionVersions.questionId, qRow.id),
            eq(questionVersions.isCurrent, true)
          )
        )
        .returning({ id: questionVersions.id });

      fileUpdated += updated.length;
    }

    totalUpdated += fileUpdated;
    console.log(`[backfill-ctx] ${file}: ${fileUpdated} versões atualizadas`);
  }

  console.log(`[backfill-ctx] TOTAL: ${totalUpdated} versões atualizadas`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[backfill-ctx] ERRO:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
