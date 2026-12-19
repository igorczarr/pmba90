# PMBA 90 — Memória Curta (Foco Imediato)

## Foco Atual
Onda C commitada e validada (`13fbc7a`, `dcdc9d8`, `4ff9046`); Onda D (Aquisição de Fontes, Biblioteca Didática Lote 1, Videoaulas, Resumos e Cronograma Adaptativo Diário na Home e `/estudar`) implementada, validada e pronta para uso diário.

## Feito Nesta Sessão
- **Onda C Consolidada:** 3 commits semânticos sobre `816e78d` + `smoke-test-runtime.ts --with-reports --with-behavior` (`SUCESSO TOTAL`).
- **Coleta Auditável de Fontes (`scripts/library_ingest/`):** `66` fontes catalogadas em `data/library/sources-manifest.json` (`42` baixadas e extraídas em `/storage/library/`, `3` `manual_required`, `21` `unavailable` — `planalto.gov.br` reseta clientes HTTP não-navegador). Testes Python `6/6 OK`.
- **Schema & Importador (`src/db/schema/library.ts`):** `+9` tabelas aditivas (`40` ativas no Neon), `npm run db:push` aplicado sem perdas, `study-unit-schema.ts` + `data/library/study-unit.schema.json` + `scripts/import-library.ts` (`npm run library:import` idempotente).
- **Lote 1 Didático Profundo (`data/library/`):** `12` unidades âncora (1 por disciplina PMBA), `41` entradas de videoaulas/pesquisas curadas, `10` canais monitorados, `6` fichas de repertório (`Os Sertões`, `Policarpo Quaresma`, `O Cortiço`, `Quincas Borba`, `MJSP 2PDA`, `CF/88 art. 144`) e matriz comparativa `PMBA × PMAL × PMSE × PMPE`.
- **Anotações de Leitura:** tabela aditiva `user_study_annotations` (`41` tabelas no Neon), motor puro `text-annotations.ts`, APIs `/api/v1/library/annotations` (`GET/POST/PATCH/DELETE`), barra contextual de grifo, sublinhado, marcador de ponto e comentário (cores Ouro, Oliva e Carmim), painel filtrável no leitor e listagem em `/estudar/caderno`.
- **Motor Adaptativo & UI:** `adaptive-schedule.ts` (vídeo sozinho nunca valida domínio/XP; exige resumo + questões inéditas confiáveis), rotas `/api/v1/library/**`, recálculo em tempo real em `practice/responses` e `behavior/profile`, dock de 5 abas atualizado (`Início`, `Estudar`, `Prática`, `Simulados`, `Carreira`), `DailyStudyStudio` direto na Home (`/`), hub `/estudar` (`[slug]`, `videos`, `caderno`, `fontes`) e filtro `skillId` em `/resolver`.

## Arquivos Principais
- `scripts/library_ingest/{source_registry,acquire_sources,test_acquire_sources}.py`, `scripts/import-library.ts`
- `data/library/{sources-manifest,study-unit.schema,videos-seed,channels-seed,repertoire-seed,editais-comparativo}.json`, `data/library/units/lote-01-{gerais,especificas}.json`
- `src/db/schema/library.ts`, `src/modules/library/{study-unit-schema,adaptive-schedule,library-queries,library-service}.ts`
- `src/app/api/v1/library/**`, `src/app/(app)/estudar/**`, `src/components/library/**`

## Próximo Passo Atômico
Usar o fluxo diário na Home (`/`) e em `/estudar`, baixar manualmente as leis prioritárias do Planalto/OHCHR/IBGE se desejar extração local para RAG futuro e, no próximo ciclo, gerar os Lotes 2 e 3 para as 18 habilidades (`skills`) restantes.
