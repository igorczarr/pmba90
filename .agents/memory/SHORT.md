# PMBA 90 — Memória Curta (Foco Imediato)

## Foco Atual
Milestone 1 + 3 Bancos completos no Neon PostgreSQL (1.550 questões, 4 Provas Oficiais e 30 Simulados) prontos para validação manual em `localhost:3000` e primeiro commit limpo.

## Feito Nesta Sessão
- Scaffold completo Next.js 16.5.2 + TypeScript strict + Tailwind 4 + Drizzle ORM (24 tabelas Onda 1) + Better Auth + `ts-fsrs` (`FSRS-6` por `skill_id`) + taxonomia `E1`–`E9`.
- Conectado ao Neon PostgreSQL (`.env.local` protegido no `.gitignore`), schema aplicado (`drizzle-kit push --force`) e seed SAEB 02/2022 carregado (12 disciplinas, 30 habilidades, 24 questões demo).
- Ingeridos 7 PDFs únicos de `storage/provas e simulados/` (526 questões, 4 provas históricas oficiais em `examinations`) + gerado `docs/analise-incidencia-pmba.md`.
- Criado e importado o **Banco Comentado Dia a Dia (1.000/1.000 questões inéditas)** com 5 alternativas comentadas, legislação vigente e gabaritos equilibrados (`0` erros, `0` duplicatas).
- Congelados **30 Simulados** em `examinations` (`2.308` `examination_items`) e separados os 3 bancos na API (`/api/v1/exams/catalog`, `/api/v1/exams/[id]/start`, `bankMode`) e UI (`/simulados`, `/resolver`, `/banco`).

## Arquivos em Jogo
- Domínio/DB: `src/db/schema/*.ts`, `src/db/index.ts`, `src/modules/{scoring,learning-engine,revision-engine,analytics,questions}/*`
- Scripts/Dados: `scripts/pdf_extractor/extract_storage_corpus.py`, `scripts/ingest-storage-exams.ts`, `scripts/validate-and-import-commented.ts`, `scripts/build-30-simulados.ts`, `data/{seed,answer-keys,extracted,commented-bank}/`
- API/UI: `src/app/api/v1/**`, `src/app/(app)/{page,resolver,revisoes,simulados,desempenho,banco}/**`, `src/components/{practice,exams,banco,shell}/**`

## Status de Verificação
- `python -m unittest discover -s scripts/pdf_extractor`: 2/2 OK
- `npm run typecheck` + `npm run lint`: 0 erros
- `npm test` (Vitest): 7/7 arquivos, 17/17 testes OK
- `npm run build` + `verify-fast`: VERDE (Secret Scan, TypeScript e Build)
- **Git:** alterações ainda não commitadas (HEAD em `585da28 Initial commit from Create Next App`).

## Próximo Passo Atômico
Rotacionar a senha do Neon (se ainda não rotacionada), fazer smoke test manual em `http://localhost:3000` (cadastro admin, `/resolver`, `/revisoes`, `/simulados`), commitar o Milestone 1 e decidir a próxima frente (textos-base de Português nas provas oficiais + botão reportar questão, OCR FCC 2012 ou Fase 4 IA/RAG).
