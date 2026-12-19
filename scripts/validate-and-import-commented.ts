import { config } from 'dotenv';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { getDb } from '@/db';
import {
  type QuestionImportBundle,
  questionImportBundleSchema,
} from '@/modules/questions/import-schema';
import { importQuestionBundle } from '@/modules/questions/import-service';

config({ path: '.env.local' });

const TARGET_TOTAL = 1000;
const SHOULD_IMPORT = process.argv.includes('--import');

function normalizeStem(stem: string): string {
  return stem
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function main() {
  const dir = path.resolve(process.cwd(), 'data/commented-bank');
  const entries = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();

  if (entries.length === 0) {
    console.error('Nenhum arquivo JSON encontrado em data/commented-bank/');
    process.exit(1);
  }

  const seenCodes = new Set<string>();
  const seenStems = new Set<string>();
  const letterDist = new Map<string, number>();
  const subjectDist = new Map<string, number>();
  const validationErrors: string[] = [];
  const parsedBundles: Array<{ file: string; bundle: QuestionImportBundle }> = [];
  let totalQuestions = 0;

  for (const file of entries) {
    const raw = await readFile(path.join(dir, file), 'utf-8');
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch (e) {
      validationErrors.push(`${file}: JSON inválido (${e instanceof Error ? e.message : String(e)})`);
      continue;
    }

    const res = questionImportBundleSchema.safeParse(json);
    if (!res.success) {
      validationErrors.push(
        `${file}: schema inválido (${res.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join(' | ')})`
      );
      continue;
    }

    const bundle = res.data;
    for (const q of bundle.questions) {
      totalQuestions += 1;

      if (seenCodes.has(q.externalCode)) {
        validationErrors.push(`${file}: externalCode duplicado '${q.externalCode}'`);
      }
      seenCodes.add(q.externalCode);

      const norm = normalizeStem(q.stem);
      if (seenStems.has(norm)) {
        validationErrors.push(`${file}: stem duplicado '${q.externalCode}'`);
      }
      seenStems.add(norm);

      if (q.options.length !== 5) {
        validationErrors.push(`${file}: ${q.externalCode} tem ${q.options.length} alternativas (esperado 5)`);
      }
      for (const opt of q.options) {
        if (!opt.distractorAnalysis || opt.distractorAnalysis.trim().length < 10) {
          validationErrors.push(`${file}: ${q.externalCode} alt ${opt.letter} sem distractorAnalysis`);
        }
      }
      if (q.objectiveExplanation.trim().length < 20) {
        validationErrors.push(`${file}: ${q.externalCode} objectiveExplanation muito curta`);
      }

      const key = q.answerKey.correctLetter ?? '*';
      letterDist.set(key, (letterDist.get(key) ?? 0) + 1);
      subjectDist.set(q.subjectSlug, (subjectDist.get(q.subjectSlug) ?? 0) + 1);
    }

    parsedBundles.push({ file, bundle });
  }

  console.log(`Arquivos lidos: ${entries.length} | Total de questões: ${totalQuestions}/${TARGET_TOTAL}`);
  console.log('Por disciplina:', Object.fromEntries(Array.from(subjectDist.entries()).sort()));
  console.log(
    'Distribuição de gabaritos:',
    Object.fromEntries(
      Array.from(letterDist.entries())
        .sort()
        .map(([k, v]) => [k, `${v} (${((v / Math.max(totalQuestions, 1)) * 100).toFixed(1)}%)`])
    )
  );

  if (validationErrors.length > 0) {
    console.error(`ERROS DE VALIDAÇÃO (${validationErrors.length}):`);
    for (const e of validationErrors.slice(0, 25)) {
      console.error('  -', e);
    }
    if (validationErrors.length > 25) {
      console.error(`  ... e mais ${validationErrors.length - 25} erros.`);
    }
    process.exit(1);
  }

  if (totalQuestions !== TARGET_TOTAL) {
    console.warn(`AVISO: Total atual é ${totalQuestions}, meta é ${TARGET_TOTAL}.`);
  }

  if (!SHOULD_IMPORT) {
    console.log('Validação 100% verde! Use --import para carregar no Neon.');
    return;
  }

  const db = getDb();
  let totalInserted = 0;
  let totalSkipped = 0;
  let totalErr = 0;

  for (const { file, bundle } of parsedBundles) {
    const report = await importQuestionBundle(db, bundle);
    totalInserted += report.inserted;
    totalSkipped += report.skipped;
    totalErr += report.errors.length;
    console.log(
      `[import ${file}] inserted=${report.inserted} skipped=${report.skipped} errors=${report.errors.length}`
    );
    if (report.errors.length > 0) {
      console.error('  errors:', report.errors.slice(0, 5));
    }
  }

  console.log(`Resumo importação: inserted=${totalInserted} skipped=${totalSkipped} errors=${totalErr}`);
  if (totalErr > 0) process.exit(1);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Falha:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
