# PMBA 90 — Memória Curta (Foco Imediato)

## Foco Atual
Onda de Integridade de Dados, Briefing Diário, 18 Patentes PMBA, Layout Widescreen (`1440px`), `/configuracoes` e Dock Pill único (5 abas) concluída e verde — pendente apenas commit semântico e inspeção visual final.

## Feito Nesta Sessão
- **Integridade de Dados & Simulados:** corrigidas fronteiras `KNOWN_RANGES` (`fcc-2023`, `fcc-2009`, `simulado-2017`, `simulado-2019`), regerados JSONs (`35` `contextText`, `pua_left=0`), backfill idempotente no Neon (`48` questões atualizadas, UUIDs preservados) e reconstrução de `28` simulados (03–30, `0` tentativas; `Simulado 21` com `0` intrusas).
- **Missão Semanal ISO & Briefing Diário:** `weekly_precision_50` migrada para semana ISO `America/Bahia` (`YYYY-Www`) com expiração automática de períodos vencidos; criado motor `daily-briefing.ts` (28 frases diárias, análise de acertos sem chutes e 3 sugestões acionáveis).
- **Léxico & 18 Patentes PMBA:** escala derivada `Cadete I (CAD I)` → `Coronel (CEL PM)`, 10 condecorações e limpeza de jargões/parênteses técnicos em todas as telas; 8 pilares visuais adaptados ao ADR-007 (`.surface-panel`, `.surface-elevated`, `.surface-dock`, `.animate-enter`).
- **Layout Widescreen (`1440px`) & Navegação:** removida sidebar fixa e funis `max-w-3xl`/`max-w-6xl`; criado header minimalista sem borda inferior (notificações reais do Neon à esquerda, busca funcional `/banco?q=` com atalho `/` no centro, tema e foto/avatar à direita), dock pill único de 5 abas (`Início`, `Prática`, `Simulados`, `Carreira`, `Configurações` — nome visível apenas na aba ativa) e `SectionSubnav`.
- **Perfil & Configurações (`/configuracoes`):** nova API `PATCH /api/v1/user/profile` (Zod estrito bloqueando SVG/`javascript:`) + painel de nome, foto redimensionada (`256×256`), metas de estudo e tema.

## Arquivos em Jogo
- Dados/Scripts: `scripts/pdf_extractor/{extract_storage_corpus,test_extract_exam}.py`, `scripts/{backfill-extracted-taxonomy,build-30-simulados}.ts`, `data/extracted/{fcc-2023,fcc-2009,simulado-2017,simulado-2019}.json`
- Comportamento/Perfil: `src/modules/behavior/{streak,gamification,daily-briefing,behavior-service,behavior-queries,next-best-action,performance-intelligence}.ts`, `src/modules/user/profile-schema.ts`, `src/app/api/v1/user/profile/route.ts`, `src/app/api/v1/questions/route.ts`
- Shell/UI: `src/components/shell/{app-shell,top-header,floating-dock,nav-items,section-subnav}.tsx`, `src/components/settings/settings-panel.tsx`, `src/app/(app)/configuracoes/page.tsx`, `src/components/behavior/{command-center,daily-briefing-panel,missions-hub,performance-center}.tsx`, `src/components/{practice/question-runner,exams/exam-runner,banco/bank-manager}.tsx`, `src/app/globals.css`

## Status de Verificação
- `python -m unittest discover -s scripts/pdf_extractor -v`: **5/5 OK**
- Auditoria SQL Neon: **48 questões corrigidas**, `Simulado 21 total=40 intruders=0`
- `npm test` (Vitest): **14/14 arquivos, 40/40 testes OK**
- `npm run lint` + `npm run typecheck`: **0 erros, 0 warnings**
- `verify-fast`: **VERDE** (Secret Scan PASS, TypeScript 5,6s, Build 11,8s)
- **Git:** `HEAD` em `816e78d` com **alterações desta sessão ainda não commitadas**.

## Próximo Passo Atômico
Validar visualmente `/`, `/resolver`, `/desempenho`, `/missoes` e `/configuracoes` em `http://localhost:3000`, organizar 2–3 commits semânticos do working tree atual e re-executar `smoke-test-runtime.ts --with-reports --with-behavior`.
