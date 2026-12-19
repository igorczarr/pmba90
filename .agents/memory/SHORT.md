# PMBA 90 — Memória Curta (Foco Imediato)

## Foco Atual
Onda C (`13fbc7a`, `dcdc9d8`, `4ff9046`) e Onda D (`ebd0412`, `c174bb2`, `37faeac`, `83628fa`) concluídas, validadas e commitadas (`HEAD: 83628fa`, árvore limpa).

## Feito Nesta Sessão
- **Onda C consolidada:** 3 commits semânticos sobre `816e78d` + smoke test E2E (`--with-reports --with-behavior`) verde.
- **Aquisição de Fontes (`scripts/library_ingest/`):** `66` fontes catalogadas em `data/library/sources-manifest.json` (`42` baixadas e extraídas em `/storage/library/`, `3` `manual_required`, `21` `unavailable` — `planalto.gov.br` reseta HTTP não-navegador).
- **Schema & Importador (`src/db/schema/library.ts`):** `+10` tabelas aditivas (**41 tabelas ativas** no Neon), `npm run db:push` aplicado sem perdas e `npm run library:import` idempotente (`2×`).
- **Lote 1 Didático & Cronograma Adaptativo:** `12` unidades âncora (1 por disciplina), `41` entradas de vídeos/pesquisas, `10` canais, `6` fichas de repertório, matriz comparativa `PMBA × PMAL × PMSE × PMPE`, `DailyStudyStudio` na Home (`/`), hub `/estudar` (4 sub-abas), filtro `skillId` em `/resolver` e dock de 5 abas atualizado (`Início`, `Estudar`, `Prática`, `Simulados`, `Carreira`).
- **Anotações de Leitura (`83628fa`):** tabela `user_study_annotations`, motor puro `text-annotations.ts`, APIs `/api/v1/library/annotations` (`GET/POST/PATCH/DELETE`), barra contextual de grifo/sublinhado/marcação/comentário (`Ouro`, `Oliva`, `Carmim`), painel filtrável no leitor e listagem em `/estudar/caderno`.

## Arquivos em Jogo
- `scripts/library_ingest/{source_registry,acquire_sources,test_acquire_sources}.py`, `scripts/import-library.ts`, `scripts/smoke-test-runtime.ts`
- `data/library/{sources-manifest,study-unit.schema,videos-seed,channels-seed,repertoire-seed,editais-comparativo}.json`, `data/library/units/lote-01-{gerais,especificas}.json`
- `src/db/schema/library.ts`, `src/modules/library/{study-unit-schema,adaptive-schedule,text-annotations,library-queries,library-service}.ts`
- `src/app/api/v1/library/**`, `src/app/(app)/estudar/**`, `src/components/library/**`, `src/components/shell/nav-items.ts`

## Status de Verificação
- `python -m unittest discover -s scripts/library_ingest -v`: **6/6 OK**
- `npm run library:import` (2×): **idempotente** (`66` fontes, `12` unidades, `41` vídeos, `10` canais, `6` repertórios)
- `npm test` (Vitest): **17/17 arquivos, 51/51 testes PASS**
- `npm run lint` + `npm run typecheck`: **0 erros, 0 warnings**
- `verify-fast`: **VERDE** (Secret Scan PASS, TypeScript `11,2s`, Build Next.js `17,7s`)
- `smoke-test-runtime.ts --with-reports --with-behavior --with-library`: **SUCESSO TOTAL** (`10/10` com CRUD de anotações e cleanup OK)
- **Git:** `HEAD` em `83628fa` (limpo).

## Próximo Passo Atômico
Validar visualmente `/`, `/estudar`, `/estudar/[slug]` (grifo/sublinhado/comentário em Claro/Escuro e mobile) e `/estudar/caderno`, decidir coleta manual das leis do Planalto/OHCHR/IBGE e iniciar os **Lotes 2 e 3** das 18 habilidades (`skills`) restantes.
