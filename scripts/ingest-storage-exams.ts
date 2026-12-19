import { config } from 'dotenv';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { and, asc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  competitionVersions,
  examinationItems,
  examinations,
  questionVersions,
  questions,
  scoringRulesets,
  subjects,
} from '@/db/schema';
import { importQuestionBundle } from '@/modules/questions/import-service';
import type { QuestionImportBundle } from '@/modules/questions/import-schema';

config({ path: '.env.local' });

const EXTRACTED_FILES = [
  'fcc-2023.json',
  'ibfc-2020.json',
  'ibfc-2017.json',
  'fcc-2009.json',
  'simulado-2017.json',
  'simulado-2019.json',
  'simulado-2023-posedital.json',
];

const OFFICIAL_EXAM_TEMPLATES = [
  {
    slug: 'fcc-2023',
    prefix: 'PMBA-2023-FCC',
    title: 'Prova Oficial PMBA 2023 — FCC (Caderno PMM Tipo 001)',
    durationMinutes: 270,
    boardName: 'FCC',
    year: 2023,
    isDraft: false,
  },
  {
    slug: 'ibfc-2020',
    prefix: 'PMBA-2020-IBFC',
    title: 'Prova Oficial PMBA 2020 (Edital 02/2019) — IBFC',
    durationMinutes: 270,
    boardName: 'IBFC',
    year: 2020,
    isDraft: false,
  },
  {
    slug: 'ibfc-2017',
    prefix: 'PMBA-2017-IBFC',
    title: 'Prova Oficial PMBA 2017 (Edital 01/2017) — IBFC',
    durationMinutes: 270,
    boardName: 'IBFC',
    year: 2017,
    isDraft: false,
  },
  {
    slug: 'fcc-2009',
    prefix: 'PMBA-2009-FCC',
    title: 'Prova Oficial PMBA 2009 — FCC (Gabarito Pendente)',
    durationMinutes: 240,
    boardName: 'FCC',
    year: 2009,
    isDraft: true,
  },
];

async function main() {
  const db = getDb();
  const extractedDir = path.resolve(process.cwd(), 'data/extracted');

  const statsByFile: Array<{
    file: string;
    board: string;
    year: number;
    originType: string;
    questionsCount: number;
    bySubject: Map<string, number>;
    byCommand: Map<string, number>;
  }> = [];

  for (const file of EXTRACTED_FILES) {
    const raw = await readFile(path.join(extractedDir, file), 'utf-8');
    const bundle = JSON.parse(raw) as QuestionImportBundle;
    const report = await importQuestionBundle(db, bundle);
    console.log(
      `[${file}] inserted=${report.inserted} skipped=${report.skipped} errors=${report.errors.length}`
    );
    if (report.errors.length > 0) {
      console.error('  Errors:', report.errors.slice(0, 5));
    }

    const bySubject = new Map<string, number>();
    const byCommand = new Map<string, number>();
    for (const q of bundle.questions) {
      bySubject.set(q.subjectSlug, (bySubject.get(q.subjectSlug) ?? 0) + 1);
      byCommand.set(q.commandType, (byCommand.get(q.commandType) ?? 0) + 1);
    }

    statsByFile.push({
      file,
      board: bundle.source.boardName ?? 'N/A',
      year: bundle.source.examYear ?? 0,
      originType: bundle.source.originType,
      questionsCount: bundle.questions.length,
      bySubject,
      byCommand,
    });
  }

  // Register official historical examinations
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

  const subjectRows = await db.select().from(subjects);
  const areaBySubjectId = new Map(subjectRows.map((s) => [s.id, s.area]));

  for (const tpl of OFFICIAL_EXAM_TEMPLATES) {
    const existing = await db
      .select({ id: examinations.id })
      .from(examinations)
      .where(eq(examinations.title, tpl.title))
      .limit(1);

    if (existing.length > 0) {
      console.log(`[exam] já existe: ${tpl.title}`);
      continue;
    }

    const allQ = await db
      .select({
        questionId: questions.id,
        externalCode: questions.externalCode,
        subjectId: questions.subjectId,
        questionNumber: questions.questionNumber,
        versionId: questionVersions.id,
      })
      .from(questions)
      .innerJoin(
        questionVersions,
        and(
          eq(questionVersions.questionId, questions.id),
          eq(questionVersions.isCurrent, true)
        )
      )
      .orderBy(asc(questions.questionNumber));

    const matched = allQ.filter((q) =>
      q.externalCode?.startsWith(tpl.prefix + '-')
    );

    if (matched.length === 0) {
      console.warn(`[exam] sem questões para ${tpl.prefix}`);
      continue;
    }

    const [createdExam] = await db
      .insert(examinations)
      .values({
        competitionVersionId: versionRow.id,
        scoringRulesetId: ruleset.id,
        title: tpl.title,
        examType: 'historical',
        durationMinutes: tpl.durationMinutes,
        isOfficialTemplate: true,
        config: {
          catalogGroup: 'official_exams',
          boardName: tpl.boardName,
          year: tpl.year,
          prefix: tpl.prefix,
          isDraft: tpl.isDraft,
        },
      })
      .returning();

    if (!createdExam) throw new Error(`Falha ao criar prova ${tpl.title}`);

    await db.insert(examinationItems).values(
      matched.map((m, idx) => ({
        examinationId: createdExam.id,
        questionId: m.questionId,
        questionVersionId: m.versionId,
        position: idx + 1,
        weight:
          areaBySubjectId.get(m.subjectId) === 'general'
            ? ruleset.pointsPerGeneral
            : ruleset.pointsPerSpecific,
      }))
    );

    console.log(`[exam] criada: ${tpl.title} (${matched.length} itens)`);
  }

  // Generate incidence analysis markdown
  const totalBySubject = new Map<string, number>();
  const totalByCommand = new Map<string, number>();
  let totalQuestions = 0;

  for (const s of statsByFile) {
    totalQuestions += s.questionsCount;
    for (const [k, v] of s.bySubject.entries()) {
      totalBySubject.set(k, (totalBySubject.get(k) ?? 0) + v);
    }
    for (const [k, v] of s.byCommand.entries()) {
      totalByCommand.set(k, (totalByCommand.get(k) ?? 0) + v);
    }
  }

  const lines: string[] = [
    '# Análise de Incidência & Retrospecto — Provas e Simulados PMBA',
    '',
    `> Gerado automaticamente a partir da extração real dos 7 PDFs únicos de \`storage/provas e simulados/\` (**${totalQuestions} questões analisadas**).`,
    '',
    '## 1. Acervo Extraído',
    '',
    '| Arquivo | Banca / Ref | Ano | Origem | Questões Extraídas |',
    '| :--- | :--- | :---: | :--- | :---: |',
    ...statsByFile.map(
      (s) =>
        `| \`${s.file}\` | ${s.board} | ${s.year} | ${s.originType} | ${s.questionsCount} |`
    ),
    '',
    '> **Notas:** `Simulado-Gratis-Concurso-PMBA-2019-Soldado (1).pdf` era duplicata exata (MD5 idêntico) e foi ignorada. `fcc-2012-pm-ba-soldado-da-policia-militar-prova.pdf` é 100% escaneado (0 texto extraível) e aguarda OCR futuro.',
    '',
    '## 2. Distribuição Consolidada por Disciplina (Provas + Simulados)',
    '',
    '| Disciplina | Questões no Acervo | % do Acervo | Meta no Banco Comentado (1.000q) |',
    '| :--- | :---: | :---: | :---: |',
  ];

  const targets: Record<string, number> = {
    'lingua-portuguesa': 180,
    matematica: 100,
    'historia-do-brasil': 70,
    'geografia-do-brasil': 70,
    atualidades: 60,
    informatica: 70,
    'direito-constitucional': 90,
    'direitos-humanos': 70,
    'direito-administrativo': 75,
    'direito-penal': 75,
    'igualdade-racial-e-de-genero': 65,
    'direito-penal-militar': 75,
  };

  for (const [subj, cnt] of Array.from(totalBySubject.entries()).sort(
    (a, b) => b[1] - a[1]
  )) {
    const pct = ((cnt / totalQuestions) * 100).toFixed(1);
    lines.push(`| ${subj} | ${cnt} | ${pct}% | ${targets[subj] ?? 0} |`);
  }

  lines.push(
    '',
    '## 3. Padrões de Comando Identificados (Retrospecto FCC × IBFC)',
    '',
    '| Tipo de Comando | Ocorrências | % |',
    '| :--- | :---: | :---: |'
  );

  for (const [cmd, cnt] of Array.from(totalByCommand.entries()).sort(
    (a, b) => b[1] - a[1]
  )) {
    lines.push(`| \`${cmd}\` | ${cnt} | ${((cnt / totalQuestions) * 100).toFixed(1)}% |`);
  }

  lines.push(
    '',
    '## 4. Diretrizes de Elaboração para o Banco Comentado (1.000q) e 30 Simulados',
    '',
    '- **FCC (2023 e 2009):** textos mais longos em Português (reescrita, sentido de conectivos, pontuação e concordância), casos práticos curtos em Direito Penal/Constitucional e literalidade refinada com distratores sutis.',
    '- **IBFC (2020 e 2017):** enunciados diretos, cobrança forte de itens I/II/III/IV e V/F, literalidade da CF/88 (arts. 5º e 144), CPM (art. 9º e crimes militares próprios), Lei Maria da Penha e Estatuto da Igualdade Racial.',
    '- **Informática:** entrou em 2019/2020 e 2023 — foco em planilhas (Excel/Calc), segurança da informação, redes e navegadores.',
    '- **Estratégia do Banco Comentado:** combinar rigor normativo (IBFC) com sofisticação interpretativa e distratores plausíveis (FCC/AOCP), cobrindo todas as 30 habilidades cadastradas.'
  );

  await writeFile(
    path.resolve(process.cwd(), 'docs/analise-incidencia-pmba.md'),
    lines.join('\n') + '\n',
    'utf-8'
  );
  console.log('Relatório salvo em docs/analise-incidencia-pmba.md');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro na ingestão:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
