# PMBA 90 — Memória Média (Roadmap & Estado dos Ciclos)

## Marcos Concluídos
- **Blueprint Técnico 01:** ADRs 001–006, diagramas, ERD e contratos em `docs/blueprint-tecnico-01.md`.
- **Milestone 1 + Acervo + Banco Comentado + 30 Simulados (`f4d791c`):** Next.js 16.5.2, Neon + Drizzle, Better Auth, `ts-fsrs` (`FSRS-6`), 1.550 questões (4 provas oficiais + 526q acervo + 1.000q inéditas comentadas) e 30 simulados congelados (`2.308` itens).
- **Redesign Visual US Army × PMBA (`f4d791c`):** paleta cáqui/oliva/ouro, `@fontsource/ibm-plex-sans` + `ibm-plex-mono` offline, tema claro padrão e 40 regras Anti-AI.
- **Onda A (`98e45bc`):** `/storage/` fora do repo, smoke test E2E no Neon `Pool`, 35 `contextText` de Português (`pua_left=0`) e sistema completo `question_reports`.
- **Onda B — BIPL v1.0 (`816e78d`):** 6 tabelas comportamentais no Neon (total 31 tabelas), motores puros (`streak`, `gamification`, `next-best-action`, `performance-intelligence`), hooks antifarming e rotas `/api/v1/behavior/**`.
- **Onda C — Integridade, Widescreen & Identidade PMBA (working tree pronto para commit):** correção de `KNOWN_RANGES` + backfill de 48 questões no Neon + rebuild de 28 simulados (03–30), missão semanal ISO (`YYYY-Www`) + expiração automática, Briefing Diário de Assertividade, 18 patentes derivadas PMBA (`Cadete I → Coronel`), layout widescreen `1440px` em 12 colunas (fim dos funis `max-w-3xl`), header minimalista com notificações reais + busca `/banco?q=` + avatar, dock pill único de 5 abas e página `/configuracoes` (`PATCH /api/v1/user/profile`).

## Lições Aprendidas (Não Repetir)
- `importQuestionBundle` exige batch inserts (chunks de 50) no Neon HTTP.
- `ts-fsrs` v6 (`DefaultScheduler FSRS-6`) exige `scheduleStatus` no input de restauração do card.
- Evitar `next/font/google`; `@fontsource/ibm-plex-sans` e `ibm-plex-mono` compilam offline no Next 16.5.2.
- Na união Drizzle `NeonHttpDatabase | NeonDatabase`, `.returning({ ... })` diverge entre HKTs — manter helpers com tipo explícito e validar via `tsc --noEmit`.
- ESLint React 19 bloqueia `setState` síncrono em `useEffect` (`react-hooks/set-state-in-effect`); usar `key` em componentes ou atualização em handlers/assíncrono com flag `cancelled`.
- `KNOWN_RANGES` em extração de PDF precisa ser auditado contra cabeçalhos reais de todas as seções (não apenas o primeiro desvio) e testado por contiguidade.

## Dívidas Abertas & Próximo Ciclo
- **Imediato:** commitar working tree da Onda C em commits semânticos e rodar `smoke-test-runtime.ts --with-reports --with-behavior` contra `localhost:3000`; confirmar rotação da senha do Neon.
- **Acervo oficial:** recortar imagens das 4 questões visuais IBFC (charge 2020 Q10 e tirinha 2017 Q7–Q9); conferir gabaritos de `FCC 2009` (59q) e `Pós-Edital 2023` (78q); OCR para `FCC 2012` (17 págs escaneadas).
- **Qualidade editorial:** enriquecer comentários das 232 questões oficiais (hoje gabarito Nível A com explicação placeholder).
- **Próximas ondas (após 7 dias de uso real):** Fase 4 (Tutor IA + RAG `pgvector` via Vercel AI SDK), P2 Social/Ligas (somente com coorte real), P3 ML/Contextual Bandits e redação/TAF/PWA.
