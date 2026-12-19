# PMBA 90 — Blueprint Técnico 01

**Versão:** 1.0  
**Data de referência:** 15 de dezembro de 2026  
**Escopo:** Arquitetura, ADRs, ERD (Onda 1 e Onda 2), Regras Pedagógicas Determinísticas, Contratos de API e Backlog do Milestone 1.

---

## 1. Decisões Arquiteturais Consolidadas (ADRs)

| ADR | Decisão | Justificativa & Trade-off |
| :--- | :--- | :--- |
| **ADR-001** | **Modular Monolith** em Next.js App Router + TypeScript `strict` | Domínio isolado em `src/modules/*` sem microserviços. Corte deliberado de Inngest, Sentry, OpenTelemetry e PostHog no Milestone 1 para entregar o núcleo pedagógico rápido; entram na Fase 4+. |
| **ADR-002** | **Neon PostgreSQL + Drizzle ORM** com **Schema em 2 Ondas** | Postgres serverless com `pgvector` nativo. Onda 1 cria 24 tabelas core ativas; Onda 2 (RAG, IA, Redação, TAF, auditoria editorial) sobe nas Fases 4–6. |
| **ADR-003** | **Better Auth** persistido no próprio Neon | Email/senha + sessões seguras no banco e campo `role` (`candidate \| admin \| reviewer`) pronto para evoluir para RBAC completo. |
| **ADR-004** | **Imutabilidade Histórica** de Questões, Gabaritos e Respostas | `question_versions` congela enunciados; `question_answer_keys` versiona retificações/anulações; `attempt_responses` guarda `question_version_id`, `answer_key_id` e `is_first_seen`. |
| **ADR-005** | **FSRS (`ts-fsrs`) centrado em `skill_id`** (Inédita-First) | O scheduler agenda a *habilidade*, não a questão fixa. Ao vencer a revisão, o motor seleciona prioritariamente uma questão **inédita** daquela `skill_id`. |
| **ADR-006** | **Ingestão Híbrida + IA Desacoplada** | Importador JSON validado por Zod + script Python local (`PyMuPDF`) preservando página/origem. Camada de IA desacoplada em `src/modules/ai/` para entrar na Fase 3–4. |

---

## 2. Arquitetura do Sistema

```mermaid
flowchart TD
    subgraph Client["Cliente (Desktop & Mobile — Dark-first Linear UI)"]
        UI_Solve["Tela de Resolução & Simulado"]
        UI_Dash["Painel Diagnóstico & Analytics"]
        UI_Rev["Central de Revisão Inteligente"]
        UI_Admin["Catálogo & Importador JSON"]
    end

    subgraph NextApp["Next.js App Router (Modular Monolith)"]
        Auth["Better Auth + RBAC Guard"]
        API["Route Handlers (/api/v1/*) + Zod"]
        subgraph Domain["Módulos de Domínio (src/modules/*)"]
            M_Comp["competitions & syllabus"]
            M_Quest["questions & ingestion"]
            M_Prac["practice & examinations"]
            M_Score["scoring (gabarito versionado)"]
            M_Learn["learning-engine (E1-E9 + domínio)"]
            M_Rev["revision-engine (ts-fsrs por skill)"]
            M_Ana["analytics (inéditas vs repetidas)"]
            M_AI["ai (interface multi-provedor — Fase 3-4)"]
        end
    end

    subgraph LocalPipeline["Pipeline Documental Local (Python 3.13)"]
        PDF["Provas PMBA (.pdf)"] --> PyMuPDF["scripts/pdf_extractor (PyMuPDF)"]
        PyMuPDF --> JSON_Stage["JSON Revisável + Página Origem"]
    end

    subgraph Data["Neon PostgreSQL"]
        DB_Core["Onda 1: Core Pedagógico & FSRS (24 tabelas)"]
        DB_Wave2["Onda 2 (Fase 4-6): pgvector RAG, IA, Redação, TAF"]
    end

    Client --> Auth
    Auth --> API
    API --> Domain
    Domain --> DB_Core
    JSON_Stage -->|"CLI / API Import Idempotente"| M_Quest
    M_AI -.->|"Fase 4+"| DB_Wave2
```

---

## 3. Modelagem de Dados (ERD — Onda 1 e Onda 2)

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ accounts : has
    users ||--o{ attempts : performs
    users ||--o{ review_states : tracks
    users ||--o{ review_events : logs

    competitions ||--o{ competition_versions : versions
    competition_versions ||--o{ scoring_rulesets : defines
    competition_versions ||--o{ examinations : structures

    subjects ||--o{ topics : contains
    topics ||--o{ subtopics : contains
    subtopics ||--o{ skills : decomposes

    question_sources ||--o{ questions : originates
    questions ||--o{ question_versions : snapshots
    question_versions ||--o{ question_options : has
    question_versions ||--o{ question_answer_keys : keys
    questions ||--o{ question_skill_map : maps
    skills ||--o{ question_skill_map : mapped_by

    examinations ||--o{ examination_items : composes
    question_versions ||--o{ examination_items : pinned_in
    examinations ||--o{ attempts : evaluated_by

    attempts ||--o{ attempt_responses : records
    question_versions ||--o{ attempt_responses : answered_on
    question_answer_keys ||--o{ attempt_responses : graded_by
    attempt_responses ||--o{ error_diagnoses : diagnosed_as
    skills ||--o{ review_states : scheduled_for
    review_states ||--o{ review_events : history
    attempt_responses ||--o{ review_events : triggers
```

### Onda 1 (24 tabelas ativas)
- **Identidade & Auth (4):** `users`, `sessions`, `accounts`, `verifications`.
- **Concursos & Editais (3):** `competitions`, `competition_versions`, `scoring_rulesets`.
- **Taxonomia 5 Níveis (4):** `subjects`, `topics`, `subtopics`, `skills`.
- **Banco de Questões Imutável (6):** `question_sources`, `questions`, `question_versions`, `question_options`, `question_answer_keys`, `question_skill_map`.
- **Provas & Tentativas (4):** `examinations`, `examination_items`, `attempts`, `attempt_responses`.
- **Motor Pedagógico & FSRS (3):** `error_diagnoses`, `review_states`, `review_events`.

### Onda 2 (Especificada para Fases 4–6)
`source_documents`, `rag_chunks` (`vector(1536)` + HNSW + Full-Text GIN), `ai_runs`, `generated_content`, `editorial_reviews`, `study_plans`, `study_sessions`, `essays`, `taf_logs`, `audit_logs`.

---

## 4. Regras Determinísticas do Motor Pedagógico

### Matriz Confiança × Resultado → FSRS Rating & Sugestão E1–E9
- **Correto + Confiança 4 (≤ 1,5× esperado):** `Easy (4)` | Sem erro | Domínio pleno se `is_first_seen`.
- **Correto + Confiança 3 (ou 4 com tempo > 1,5×):** `Good (3)` | Sem erro | Positivo se `is_first_seen`.
- **Correto + Confiança 2:** `Hard (2)` | Flag baixa confiança | Não consolida domínio.
- **Correto + Confiança 1:** `Again (1)` | Sugere **`E9` (Acerto por chute)** | Ignorado no domínio confiável.
- **Incorreto + Confiança 4:** `Again (1)` | Sugere **`E8` (Excesso de confiança)**.
- **Incorreto + Confiança 3:** `Again (1)` | Sugere **`E4` (Confusão conceitual)**.
- **Incorreto + Confiança 1–2:** `Again (1)` | Sugere **`E1` (Desconhecimento)** se 0 acertos prévios na skill, senão **`E2` (Esquecimento)**.
- **Incorreto + Tempo > 1,8× esperado:** adiciona sugestão secundária **`E7` (Gestão de tempo)**.

### Separação Anti-Vaidade
- **Precisão Inédita Confiável:** `%` em `is_first_seen = true` e `confidence_level >= 2` (exclui `E9`).
- **Domínio por Habilidade:** abaixo de `mastery_min_sample` (20 inéditas confiáveis), retorna sempre `amostra_insuficiente`.

---

## 5. Contratos de API (`/api/v1/*`)
- `GET /api/v1/syllabus`
- `GET /api/v1/questions`
- `POST /api/v1/questions/import` (`admin`)
- `POST /api/v1/questions/:id/answer-key` (`admin`)
- `POST /api/v1/practice/sessions`
- `POST /api/v1/practice/responses`
- `PATCH /api/v1/practice/responses/:id/diagnosis`
- `POST /api/v1/exams`
- `POST /api/v1/exams/:id/submit`
- `GET /api/v1/reviews/today`
- `GET /api/v1/analytics/overview`
- `GET /api/v1/analytics/skills`
