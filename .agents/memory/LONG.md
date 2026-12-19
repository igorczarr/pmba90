# PMBA 90 — Memória Longa (DNA, Arquitetura e Decisões Definitivas)

## Missão do Produto
Sistema de preparação de alto desempenho para o concurso de Soldado da Polícia Militar da Bahia (PMBA), orientado por evidências científicas (Active Recall, Spaced Repetition FSRS, Interleaving, Feedback Corretivo e Simulação). A unidade de valor não é o volume de questões respondidas, mas a **competência demonstrada em questões inéditas** e a eliminação sistemática das causas de erro (`E1`–`E9`).

## Decisões Arquiteturais Definitivas (ADRs)
- **ADR-001 (Modular Monolith):** Next.js App Router + TypeScript `strict` (`noUncheckedIndexedAccess: true`), módulos isolados em `src/modules/*`. Sem microserviços nem infraestrutura prematura (Inngest, Sentry, OpenTelemetry, PostHog entram somente na Fase 4+).
- **ADR-002 (Neon PostgreSQL + Drizzle ORM em 2 Ondas):** Onda 1 contém 24 tabelas core (Better Auth + concursos/editais + taxonomia 5 níveis + questões/gabaritos imutáveis + tentativas/respostas + erros E1–E9 + FSRS). Onda 2 (RAG `pgvector`, IA, Redação, TAF, auditoria) entra nas Fases 4–6.
- **ADR-003 (Better Auth no Neon):** Autenticação self-hosted persistida no próprio PostgreSQL com roles (`candidate`, `admin`, `reviewer`).
- **ADR-004 (Imutabilidade Histórica):** `question_versions` congela enunciados; `question_answer_keys` versiona retificações/anulações; `attempt_responses` guarda `question_version_id`, `answer_key_id` e `is_first_seen`. Retificações recalculam resultados preservando a resposta original.
- **ADR-005 (FSRS por Habilidade — Inédita-First):** `ts-fsrs` agenda `skill_id`, não questões fixas. Na revisão, seleciona prioritariamente questões inéditas da habilidade; se o estoque zerar, sinaliza fallback explicitamente sem inflar precisão inédita.
- **ADR-006 (Ingestão Híbrida & IA Desacoplada):** Importação idempotente via JSON validado por Zod + extrator local Python 3.13 (`PyMuPDF`) preservando página/origem. Camada de IA abstraída em `src/modules/ai/` para entrar na Fase 3–4 mantendo o núcleo 100% determinístico.

## Invariantes Inegociáveis
1. Nunca misturar questões oficiais com questões inéditas/simuladas.
2. Nunca misturar precisão em questões inéditas com precisão em questões repetidas.
3. Nunca contar acerto por chute (`E9` / confiança 1) como conhecimento consolidado.
4. Nunca codificar o edital SAEB 02/2022 como regra imutável — todo edital e ruleset é versionado no banco.
5. Nunca inventar métricas ou exibir dados fictícios em dashboards.
