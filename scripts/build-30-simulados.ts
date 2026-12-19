import { config } from 'dotenv';
import { and, asc, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  attempts,
  competitionVersions,
  examinationItems,
  examinations,
  questionVersions,
  questions,
  scoringRulesets,
  subjects,
} from '@/db/schema';

config({ path: '.env.local' });

interface PoolItem {
  questionId: string;
  versionId: string;
  externalCode: string;
  subjectSlug: string;
  area: 'general' | 'specific';
  difficulty: number;
  commandType: string;
  originType: string;
  questionNumber: number | null;
}

const FULL_EXAM_QUOTAS: Record<string, number> = {
  'lingua-portuguesa': 14,
  matematica: 8,
  'historia-do-brasil': 7,
  'geografia-do-brasil': 7,
  atualidades: 7,
  informatica: 7,
  'direito-constitucional': 6,
  'direitos-humanos': 5,
  'direito-administrativo': 5,
  'direito-penal': 5,
  'igualdade-racial-e-de-genero': 4,
  'direito-penal-militar': 5,
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  const rand = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function pickBalanced(
  pool: PoolItem[],
  quotas: Record<string, number>,
  usageCount: Map<string, number>,
  seed: number,
  predicate?: (p: PoolItem) => boolean
): PoolItem[] {
  const eligible = predicate ? pool.filter(predicate) : pool;
  const result: PoolItem[] = [];
  const chosenIds = new Set<string>();

  for (const [slug, qty] of Object.entries(quotas)) {
    const bySubj = shuffleWithSeed(
      eligible.filter((p) => p.subjectSlug === slug && !chosenIds.has(p.questionId)),
      seed + slug.length * 17
    ).sort((a, b) => (usageCount.get(a.questionId) ?? 0) - (usageCount.get(b.questionId) ?? 0));

    let picked = 0;
    for (const item of bySubj) {
      if (picked >= qty) break;
      result.push(item);
      chosenIds.add(item.questionId);
      usageCount.set(item.questionId, (usageCount.get(item.questionId) ?? 0) + 1);
      picked += 1;
    }

    // Fallback from full pool if predicate pool is exhausted for that subject
    if (picked < qty && predicate) {
      const fallback = shuffleWithSeed(
        pool.filter((p) => p.subjectSlug === slug && !chosenIds.has(p.questionId)),
        seed + 999
      ).sort((a, b) => (usageCount.get(a.questionId) ?? 0) - (usageCount.get(b.questionId) ?? 0));

      for (const item of fallback) {
        if (picked >= qty) break;
        result.push(item);
        chosenIds.add(item.questionId);
        usageCount.set(item.questionId, (usageCount.get(item.questionId) ?? 0) + 1);
        picked += 1;
      }
    }
  }

  return result;
}

async function main() {
  const db = getDb();

  const [versionRow] = await db
    .select()
    .from(competitionVersions)
    .where(eq(competitionVersions.code, 'SAEB-02-2022'))
    .limit(1);
  if (!versionRow) throw new Error('Versão SAEB-02-2022 não encontrada.');

  const [ruleset] = await db
    .select()
    .from(scoringRulesets)
    .where(
      and(
        eq(scoringRulesets.competitionVersionId, versionRow.id),
        eq(scoringRulesets.isActive, true)
      )
    )
    .limit(1);
  if (!ruleset) throw new Error('Ruleset ativo não encontrado.');

  const rawPool = await db
    .select({
      questionId: questions.id,
      versionId: questionVersions.id,
      externalCode: questions.externalCode,
      subjectSlug: subjects.slug,
      area: subjects.area,
      difficulty: questions.editorialDifficulty,
      commandType: questions.commandType,
      originType: questions.originType,
      questionNumber: questions.questionNumber,
    })
    .from(questions)
    .innerJoin(subjects, eq(questions.subjectId, subjects.id))
    .innerJoin(
      questionVersions,
      and(
        eq(questionVersions.questionId, questions.id),
        eq(questionVersions.isCurrent, true)
      )
    )
    .where(eq(questions.status, 'published'))
    .orderBy(asc(questions.questionNumber));

  const pool: PoolItem[] = rawPool.map((r) => ({
    questionId: r.questionId,
    versionId: r.versionId,
    externalCode: r.externalCode ?? '',
    subjectSlug: r.subjectSlug,
    area: r.area,
    difficulty: r.difficulty,
    commandType: r.commandType,
    originType: r.originType,
    questionNumber: r.questionNumber,
  }));

  console.log(`Pool publicado total: ${pool.length} questões`);

  const usageCount = new Map<string, number>();

  interface SimuladoSpec {
    number: number;
    title: string;
    category: 'acervo' | 'completo' | 'eixo' | 'reta_final';
    durationMinutes: number;
    items: PoolItem[];
    description: string;
  }

  const specs: SimuladoSpec[] = [];

  // Simulados 01 e 02 — Reais de storage/
  const sim2017 = pool
    .filter((p) => p.externalCode.startsWith('SIM-2017-PMBA-'))
    .sort((a, b) => (a.questionNumber ?? 0) - (b.questionNumber ?? 0));
  specs.push({
    number: 1,
    title: 'Simulado 01 — Acervo PMBA 2017 (SimuladosBR)',
    category: 'acervo',
    durationMinutes: 270,
    items: sim2017,
    description: 'Simulado integral extraído do PDF em storage/ (gabarito conferido).',
  });

  const sim2019 = pool
    .filter((p) => p.externalCode.startsWith('SIM-2019-PMBA-'))
    .sort((a, b) => (a.questionNumber ?? 0) - (b.questionNumber ?? 0));
  specs.push({
    number: 2,
    title: 'Simulado 02 — Acervo PMBA 2019 (SimuladosBR)',
    category: 'acervo',
    durationMinutes: 270,
    items: sim2019,
    description: 'Simulado integral extraído do PDF em storage/ (gabarito conferido).',
  });

  // Track base pool excluding acervo simulados so 03..16 bring maximum freshness
  const mainPool = pool.filter(
    (p) =>
      !p.externalCode.startsWith('SIM-2017-PMBA-') &&
      !p.externalCode.startsWith('SIM-2019-PMBA-')
  );

  // Simulados 03..16 — 14 Simulados Completos (80q: 50 Gerais + 30 Específicas)
  const fullStyles = [
    'Padrão Edital SAEB · Calibração I',
    'Padrão Edital SAEB · Calibração II',
    'Estilo FCC · Interpretação & Casos I',
    'Estilo IBFC · Literalidade & Assertivas I',
    'Misto FCC + IBFC · Ciclo II (A)',
    'Misto FCC + IBFC · Ciclo II (B)',
    'Estilo FCC · Interpretação & Casos II',
    'Estilo IBFC · Literalidade & Assertivas II',
    'Misto FCC + IBFC · Alta Precisão I',
    'Misto FCC + IBFC · Alta Precisão II',
    'Misto FCC + IBFC · Transferência I',
    'Misto FCC + IBFC · Transferência II',
    'Misto FCC + IBFC · Simulação Plena I',
    'Misto FCC + IBFC · Simulação Plena II',
  ];

  for (let i = 0; i < 14; i++) {
    const num = 3 + i;
    const style = fullStyles[i]!;
    const preferOfficial = i % 2 === 1 ? (p: PoolItem) => p.originType === 'official' || p.originType === 'ai_generated' : undefined;
    const items = pickBalanced(mainPool, FULL_EXAM_QUOTAS, usageCount, 1000 + num * 37, preferOfficial);
    specs.push({
      number: num,
      title: `Simulado ${String(num).padStart(2, '0')} — ${style}`,
      category: 'completo',
      durationMinutes: 270,
      items,
      description: '80 questões (50 Gerais + 30 Específicas) distribuídas conforme o edital SAEB 02/2022.',
    });
  }

  // Simulados 17..26 — 10 Simulados Temáticos por Eixo
  const thematicDefs: Array<{
    num: number;
    title: string;
    durationMinutes: number;
    quotas: Record<string, number>;
    description: string;
  }> = [
    {
      num: 17,
      title: 'Simulado 17 — Conhecimentos Gerais I (50q)',
      category: undefined as never,
      durationMinutes: 150,
      quotas: {
        'lingua-portuguesa': 14,
        matematica: 8,
        'historia-do-brasil': 7,
        'geografia-do-brasil': 7,
        atualidades: 7,
        informatica: 7,
      },
      description: 'Bateria focada no bloco completo de Conhecimentos Gerais.',
    },
    {
      num: 18,
      title: 'Simulado 18 — Conhecimentos Gerais II (50q)',
      durationMinutes: 150,
      quotas: {
        'lingua-portuguesa': 14,
        matematica: 8,
        'historia-do-brasil': 7,
        'geografia-do-brasil': 7,
        atualidades: 7,
        informatica: 7,
      },
      description: 'Segunda bateria de consolidação em Conhecimentos Gerais.',
    },
    {
      num: 19,
      title: 'Simulado 19 — Específicas Jurídicas I (40q)',
      durationMinutes: 120,
      quotas: {
        'direito-constitucional': 8,
        'direitos-humanos': 6,
        'direito-administrativo': 7,
        'direito-penal': 7,
        'igualdade-racial-e-de-genero': 5,
        'direito-penal-militar': 7,
      },
      description: 'Bateria focada exclusivamente nas 6 disciplinas jurídicas.',
    },
    {
      num: 20,
      title: 'Simulado 20 — Específicas Jurídicas II (40q)',
      durationMinutes: 120,
      quotas: {
        'direito-constitucional': 8,
        'direitos-humanos': 6,
        'direito-administrativo': 7,
        'direito-penal': 7,
        'igualdade-racial-e-de-genero': 5,
        'direito-penal-militar': 7,
      },
      description: 'Segunda bateria intensiva de legislação e casos jurídicos.',
    },
    {
      num: 21,
      title: 'Simulado 21 — Intensivo Língua Portuguesa (40q)',
      durationMinutes: 110,
      quotas: { 'lingua-portuguesa': 40 },
      description: 'Interpretação, inferência, concordância, regência, crase e pontuação.',
    },
    {
      num: 22,
      title: 'Simulado 22 — Intensivo Matemática & Informática (40q)',
      durationMinutes: 120,
      quotas: { matematica: 22, informatica: 18 },
      description: 'Problemas contextualizados, proporcionalidade, planilhas e segurança.',
    },
    {
      num: 23,
      title: 'Simulado 23 — Constitucional & Direitos Humanos (40q)',
      durationMinutes: 110,
      quotas: { 'direito-constitucional': 22, 'direitos-humanos': 18 },
      description: 'Art. 5º, Art. 144, tratados internacionais e sistema interamericano.',
    },
    {
      num: 24,
      title: 'Simulado 24 — Penal & Penal Militar (40q)',
      durationMinutes: 110,
      quotas: { 'direito-penal': 20, 'direito-penal-militar': 20 },
      description: 'Teoria do crime, crimes funcionais, art. 9º do CPM e disciplina militar.',
    },
    {
      num: 25,
      title: 'Simulado 25 — Administrativo & Igualdade Racial/Gênero (40q)',
      durationMinutes: 110,
      quotas: { 'direito-administrativo': 22, 'igualdade-racial-e-de-genero': 18 },
      description: 'Poderes, atos, improbidade, Lei 7.716/89 e Lei Maria da Penha.',
    },
    {
      num: 26,
      title: 'Simulado 26 — História, Geografia da Bahia & Atualidades (40q)',
      durationMinutes: 100,
      quotas: { 'historia-do-brasil': 14, 'geografia-do-brasil': 14, atualidades: 12 },
      description: 'Foco regional na Bahia combinado com geopolítica e temas contemporâneos.',
    },
  ] as Array<{
    num: number;
    title: string;
    durationMinutes: number;
    quotas: Record<string, number>;
    description: string;
  }>;

  for (const def of thematicDefs) {
    const items = pickBalanced(mainPool, def.quotas, usageCount, 2000 + def.num * 41);
    specs.push({
      number: def.num,
      title: def.title,
      category: 'eixo',
      durationMinutes: def.durationMinutes,
      items,
      description: def.description,
    });
  }

  // Simulados 27..30 — 4 Simulados Reta Final Alta Performance (80q, dificuldade >= 3 ou comandos críticos)
  const hardPredicate = (p: PoolItem) =>
    p.difficulty >= 3 ||
    ['incorrect', 'except', 'hypothetical_case', 'inference', 'judge'].includes(
      p.commandType
    );

  for (let i = 0; i < 4; i++) {
    const num = 27 + i;
    const items = pickBalanced(
      mainPool,
      FULL_EXAM_QUOTAS,
      usageCount,
      3000 + num * 53,
      hardPredicate
    );
    specs.push({
      number: num,
      title: `Simulado ${num} — Reta Final Alta Performance ${i + 1} (80q)`,
      category: 'reta_final',
      durationMinutes: 270,
      items,
      description: '80 questões priorizando dificuldade média/alta e comandos críticos (exceto, incorreta, casos e inferência).',
    });
  }

  const rebuildUntouched = process.argv.includes('--rebuild-untouched');
  let createdCount = 0;
  let rebuiltCount = 0;
  let skippedCount = 0;

  for (const spec of specs) {
    const existing = await db
      .select({ id: examinations.id })
      .from(examinations)
      .where(eq(examinations.title, spec.title))
      .limit(1);

    if (existing.length > 0) {
      const existingExam = existing[0]!;
      if (rebuildUntouched && spec.number >= 3) {
        const [attRow] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(attempts)
          .where(eq(attempts.examinationId, existingExam.id));
        const attemptsCount = attRow?.count ?? 0;

        if (attemptsCount === 0) {
          await db
            .delete(examinationItems)
            .where(eq(examinationItems.examinationId, existingExam.id));
          if (spec.items.length > 0) {
            await db.insert(examinationItems).values(
              spec.items.map((item, idx) => ({
                examinationId: existingExam.id,
                questionId: item.questionId,
                questionVersionId: item.versionId,
                position: idx + 1,
                weight:
                  item.area === 'general'
                    ? ruleset.pointsPerGeneral
                    : ruleset.pointsPerSpecific,
              }))
            );
          }
          rebuiltCount += 1;
          console.log(
            `[rebuild] Simulado ${String(spec.number).padStart(2, '0')} — ${spec.title} (${spec.items.length} itens)`
          );
          continue;
        }

        console.log(
          `[skip-immutable] Simulado ${String(spec.number).padStart(2, '0')} já possui ${attemptsCount} tentativa(s)`
        );
      }

      skippedCount += 1;
      continue;
    }

    const [createdExam] = await db
      .insert(examinations)
      .values({
        competitionVersionId: versionRow.id,
        scoringRulesetId: ruleset.id,
        title: spec.title,
        examType: spec.category === 'eixo' ? 'custom' : 'mixed',
        durationMinutes: spec.durationMinutes,
        isOfficialTemplate: true,
        config: {
          catalogGroup: 'simulados',
          number: spec.number,
          category: spec.category,
          description: spec.description,
        },
      })
      .returning();

    if (!createdExam) throw new Error(`Falha ao criar ${spec.title}`);

    if (spec.items.length > 0) {
      await db.insert(examinationItems).values(
        spec.items.map((item, idx) => ({
          examinationId: createdExam.id,
          questionId: item.questionId,
          questionVersionId: item.versionId,
          position: idx + 1,
          weight:
            item.area === 'general'
              ? ruleset.pointsPerGeneral
              : ruleset.pointsPerSpecific,
        }))
      );
    }

    createdCount += 1;
    console.log(`[simulado ${String(spec.number).padStart(2, '0')}] ${spec.title} (${spec.items.length} itens)`);
  }

  console.log(
    `Concluído! Criados: ${createdCount} | Reconstruídos: ${rebuiltCount} | Ignorados: ${skippedCount}`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro ao construir 30 simulados:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
