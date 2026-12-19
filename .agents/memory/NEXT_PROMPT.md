/plan /grill-me

Retomando o projeto **PMBA 90** com memória atualizada em `.agents/memory/{LONG,MEDIUM,SHORT,INTELLIGENCE}.md`.

### Estado Verificado da Sessão Anterior
- **Stack & Banco (Neon PostgreSQL):** Next.js 16.5.2 + Drizzle ORM (24 tabelas Onda 1 aplicadas) + Better Auth + `ts-fsrs` (`FSRS-6` por `skill_id`) + taxonomia `E1`–`E9`.
- **Acervo real no Neon (`1.550` questões, `4` Provas Oficiais, `30` Simulados, `2.308` itens congelados):**
  - Provas Oficiais: FCC 2023 (78q), IBFC 2020 (76q), IBFC 2017 (78q) publicadas + FCC 2009 (59q draft).
  - Simulados Acervo (`storage/`): 2017 (78q), 2019 (79q) publicados + Pós-Edital 2023 (78q draft).
  - **Banco Comentado Dia a Dia:** `1.000/1.000` questões inéditas comentadas (`data/commented-bank/`, 26 lotes, 12 disciplinas, gabaritos A–E equilibrados).
  - **30 Simulados congelados:** 01–02 acervo, 03–16 completos 80q, 17–26 por eixo, 27–30 Reta Final 80q.
- **API/UI dos 3 Bancos:** `/api/v1/exams/catalog`, `/api/v1/exams/[id]/start`, `bankMode` em `/api/v1/practice/sessions`, abas em `/simulados`, seletor em `/resolver` e resumo em `/banco`.
- **Qualidade & Git:** `python unittest` (2/2), `typecheck`, `lint`, `vitest` (17/17), `next build` e `verify-fast` 100% verdes. Repositório ainda sem commit do Milestone 1 (`HEAD` em `585da28`).

### Ponto Cego Crítico & Próximo Objetivo
Antes de avançar para Fase 4 (IA/RAG), há 3 frentes prioritárias: (1) validar runtime real em `localhost:3000` (Better Auth + transação `Pool` em `practice/responses`) e commitar o Milestone 1 com `.gitignore` adequado para `storage/`; (2) corrigir a ausência de `contextText` (textos-base compartilhados de Português) nas provas oficiais extraídas de `storage/` e adicionar botão "Reportar erro" nas questões; (3) decidir se tratamos agora FCC 2012 (OCR) + gabaritos FCC 2009 ou partimos direto para o ciclo de uso diário / Fase 4.

Leia `.agents/memory/` na ordem padrão e comece pelo `/grill-me` para alinharmos qual dessas frentes executamos neste ciclo.
