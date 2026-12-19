/plan /grill-me

Retomando o projeto PMBA 90 com memória atualizada em `.agents/memory/{LONG,MEDIUM,SHORT,INTELLIGENCE}.md`.

Estado Verificado da Sessão Anterior (`HEAD: 83628fa`, árvore Git limpa)
- **Onda C consolidada:** `13fbc7a` (`fix(data)` — `KNOWN_RANGES`, backfill 48q, rebuild 28 simulados), `dcdc9d8` (`feat(behavior)` — semana ISO `America/Bahia`, briefing diário, 18 patentes PMBA, perfil) e `4ff9046` (`feat(ui)` — widescreen `1440px`, header minimalista, dock pill único, `/configuracoes`).
- **Onda D — Biblioteca Didática, Videoaulas, Cronograma Adaptativo & Anotações:** `ebd0412` (coletor Python `scripts/library_ingest/`, manifesto de `66` fontes em `data/library/sources-manifest.json` — `42` baixadas em `/storage/library/`, `3` `manual_required`, `21` `unavailable` — e seed Lote 1), `c174bb2` (schema aditivo em `src/db/schema/library.ts`, motor puro `adaptive-schedule.ts`, APIs `/api/v1/library/**`, sync em tempo real em `practice/responses` e `behavior/profile`), `37faeac` (`DailyStudyStudio` na Home `/`, hub `/estudar` com 4 sub-abas, dock 5 abas `Início/Estudar/Prática/Simulados/Carreira`, filtro `skillId`/`limit` em `/resolver`) e `83628fa` (tabela `user_study_annotations` — total **41 tabelas ativas** no Neon — motor puro `text-annotations.ts`, APIs `/api/v1/library/annotations` `GET/POST/PATCH/DELETE`, barra contextual de grifo/sublinhado/marcação/comentário em `Ouro/Oliva/Carmim` no leitor e seção consolidada em `/estudar/caderno`).
- **Verificação:** Python `unittest` `6/6`, `npm run library:import` `2×` idempotente (`66` fontes / `12` unidades / `41` vídeos / `10` canais / `6` repertórios), Vitest `17/17` (`51/51` testes), `lint` e `typecheck` `0` erros / `0` warnings, `verify-fast` **VERDE** (Secret Scan PASS, TS `11,2s`, Build `17,7s`), `smoke-test-runtime.ts --with-reports --with-behavior --with-library` **SUCESSO TOTAL** (`10/10` + CRUD de anotações).

Pontos Cegos & Frentes Abertas
- Inspeção visual manual em `http://localhost:3000` (Claro, Escuro e mobile `< 390px`) de `/`, `/estudar`, `/estudar/[slug]` (seleção de texto por toque em `AnnotatedLessonBlocks`) e `/estudar/caderno`.
- `21` fontes `unavailable` (`17` de `planalto.gov.br` e `legislabahia.ba.gov.br` com `ConnectionResetError 10054` para HTTP não-navegador; `manual-redacao-presidencia-republica` e `obmep-contagem-probabilidade-pdf` HTTP 404) + `3` `manual_required` (`dudh-1948-ohchr-pt` 403, `ibge-atlas-geografico-escolar-9ed` 403, `edital-pmse-2024-consolidado-pdf` vazio).
- Expansão da Biblioteca Didática: **Lotes 2 e 3** para as `18` habilidades (`skills`) restantes sobre `npm run library:import`.
- Qualidade do acervo oficial: recortar imagens das `4` questões visuais IBFC (`2020 Q10`, `2017 Q7–Q9`), conferir gabaritos `draft` (`FCC 2009` 59q / `Pós-Edital 2023` 78q), OCR `FCC 2012`, enriquecer `232` explicações oficiais placeholder e confirmar rotação da senha do Neon.
- Fase 4 (após 7 dias de uso real): Tutor IA + RAG `pgvector` sobre `/storage/library/`.

Leia `.agents/memory/` na ordem padrão e comece pelo `/grill-me` para alinharmos qual frente atacaremos neste novo ciclo.
