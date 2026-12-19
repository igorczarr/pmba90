/plan /grill-me

Retomando o projeto PMBA 90 com memória atualizada em .agents/memory/{LONG,MEDIUM,SHORT,INTELLIGENCE}.md.

Estado Verificado da Sessão Anterior (HEAD: 816e78d + Onda C no working tree pronta para commit)
- **Integridade de Dados (Neon):** corrigidos `KNOWN_RANGES` (`fcc-2023`, `fcc-2009`, `simulado-2017`, `simulado-2019`), `35` `contextText` preservados (`pua_left=0`), backfill idempotente de **48 questões** mantendo UUIDs e reconstrução de **28 simulados (03–30)** com `0` tentativas (`Simulado 21` com `0` intrusas).
- **BIPL & Briefing Diário:** missão semanal `weekly_precision_50` migrada para semana ISO `America/Bahia` (`YYYY-Www`) com expiração automática de períodos vencidos; criado `daily-briefing.ts` (28 frases diárias, análise de acertos sem chutes e 3 sugestões acionáveis); escala expandida para **18 patentes PMBA** (`Cadete I → Coronel`) e 10 condecorações com léxico natural.
- **Layout Widescreen & Navegação:** removida sidebar fixa e funis `max-w-3xl`/`max-w-6xl`; canvas `1440px` em grids de 12 colunas (`/`, `/missoes`, `/resolver`, `/simulados/[attemptId]`, `/configuracoes`), header minimalista sem borda inferior (notificações reais do Neon à esquerda, busca funcional `/banco?q=` com atalho `/` no centro, tema e avatar à direita), dock pill único de **5 abas** (`Início`, `Prática`, `Simulados`, `Carreira`, `Configurações` — nome visível apenas na aba ativa) e nova página `/configuracoes` com `PATCH /api/v1/user/profile` (upload `256×256` seguro).
- **Verificação:** Python unittest **5/5**, Vitest **14/14 arquivos (40/40 testes)**, `lint` e `typecheck` **0 erros / 0 warnings**, `verify-fast` **VERDE** (Secret Scan, TS 5,6s, Build 11,8s).

Pontos Cegos Críticos & Próximo Objetivo
1. Fazer commits semânticos do working tree da Onda C (hoje ~45 arquivos modificados/novos não commitados sobre `816e78d`) após inspeção visual final em `http://localhost:3000`.
2. Re-executar `smoke-test-runtime.ts --with-reports --with-behavior` contra `localhost:3000` (e validar `PATCH /api/v1/user/profile` + `GET /api/v1/questions?q=`).
3. Escolher a próxima frente após consolidar o commit e os 7 dias de uso real: recortes visuais das 4 questões IBFC, enriquecimento das 232 oficiais, gabaritos draft / OCR FCC 2012 ou Fase 4 (Tutor IA + RAG `pgvector`).

Leia .agents/memory/ na ordem padrão e comece pelo /grill-me para alinharmos o escopo deste próximo ciclo.
