# PMBA 90 — Memória Média (Roadmap & Estado dos Ciclos)

## Marcos Concluídos
- **Blueprint Técnico 01:** ADRs 001–006, diagramas, ERD Onda 1/Onda 2 e contratos salvos em `docs/blueprint-tecnico-01.md`.
- **Milestone 1 (Vertical Slice):** Next.js 16.5.2, Neon + Drizzle (24 tabelas), Better Auth, `ts-fsrs` (`FSRS-6` por `skill_id`), erros `E1`–`E9`, scoring versionado e UI Dark-first estilo Linear.
- **Acervo `storage/` (526q + 4 Provas Históricas):** FCC 2023 (78q), IBFC 2020 (76q), IBFC 2017 (78q), FCC 2009 (59q draft), SimuladosBR 2017 (78q), SimuladosBR 2019 (79q), Pós-Edital 2023 (78q draft). Análise em `docs/analise-incidencia-pmba.md`.
- **Banco Comentado Dia a Dia (1.000q):** 26 arquivos validados e importados no Neon (`0` erros, `0` duplicatas, 12 disciplinas, gabaritos A–E equilibrados entre 18,5% e 22%).
- **30 Simulados Congelados:** 01–02 acervo real, 03–16 completos 80q (50 Gerais + 30 Específicas), 17–26 temáticos por eixo (40–50q), 27–30 Reta Final Alta Performance (80q).
- **Separação dos 3 Bancos na API e UI:** `/simulados` (3 abas), `/resolver` (`bankMode: commented_daily` padrão), `/banco` (contadores reais por origem).

## Lições Aprendidas (Não Repetir)
- `importQuestionBundle` exige batch inserts (chunks de 50) para não estourar tempo no Neon HTTP.
- `ts-fsrs` v6 (`DefaultScheduler FSRS-6`) exige `scheduleStatus` no input de restauração do card.
- Evitar `next/font/google` (quebra build em ambiente sem rede externa); usar system font stacks.
- Disparo de subagentes em lote deve respeitar teto de 2–3 paralelos por onda para evitar `RESOURCE_EXHAUSTED (429)`.

## Dívidas Abertas & Próximo Ciclo
- **Prioridade imediata:** Smoke test E2E manual em `localhost:3000` (Better Auth + transação `getTransactionalDb()` em `practice/responses`) + primeiro commit limpo (avaliar `.gitignore` para `storage/`).
- **Acervo oficial:** Anexar `contextText` (textos-base compartilhados de Português) nas provas oficiais FCC 2023 / IBFC 2020 / IBFC 2017; conferir gabaritos de FCC 2009 (59q) e Pós-Edital 2023 (78q); OCR para FCC 2012 (17 págs escaneadas).
- **Qualidade contínua:** Botão "Reportar erro/imprecisão" em `/resolver` para revisão editorial das 1.000 questões Nível B; enriquecer comentários das 232 questões oficiais.
- **Onda 2 (Fases 4–6):** RAG `pgvector` + Tutor IA contextual nos erros `E1`–`E9` (Vercel AI SDK), planejador semanal, redação, TAF e PWA offline.
