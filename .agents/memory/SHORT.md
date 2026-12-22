# PMBA 90 — Memória Curta (Foco Imediato)

## Foco Atual
Ondas **E** (`e4cf725`), **F** (`4e3336a`), **Hardening Go-Live** (`d52a365`) e **Onda G** (Regiões PMBA + Corte Híbrido `N>=15` + Diagnóstico de Prontidão) concluídas, verificadas e commitadas. Schema Neon com **50 tabelas ativas** (`9` regiões × `4` recortes = `36` cortes semeados de forma idempotente).

## Feito Nesta Sessão
- **Commits semânticos:** Onda E (`e4cf725`), Onda F (`4e3336a`), ops (`859ec2a`), Hardening Go-Live (`d52a365`) e Onda G.
- **Fase 1 (Go-Live):** `/termos` e `/privacidade` (LGPD + CDC 7d) linkados no `/comprar`; `_fbp`/`_fbc` em `orders` → Meta CAPI (`meta-capi.test.ts`); `access_grants.grant_source` (`purchase | courtesy`) com `order_id` nullable; `scripts/grant-courtesy-access.ts`; `scripts/smoke-test-runtime.ts` atualizado para Clerk + gate `access_grants` + webhook `401` + `/r/[code]`; `docs/go-live-sandbox-checklist.md`.
- **Fase 2 (Onda G):** `competition_regions` + `regional_cutoffs` + `user_study_profiles.target_*`; `data/seed/pmba-regional-cutoffs.json` + `scripts/seed-regional-cutoffs.ts`; motor puro `regional-readiness.ts` (+ testes); `regional-queries.ts` (`percentile_cont` anônimo); APIs `/api/v1/behavior/{regional-cutoffs,target-region}`; UI (`RegionTargetSelector`, `ReadinessVerdictPanel`) integrada em `/desempenho`, Home (`/`), `/configuracoes` e `/simulados` (`ExamRunner` + histórico).

## Status de Verificação
- `drizzle-kit push --force` (Neon): **exit 0** (`50` tabelas ativas)
- `npm run db:seed:regions` (2× idempotente): **`OK version=SAEB-02-2022 regions=9 cutoffs=36`**
- `scripts/grant-courtesy-access.ts --dry-run` + `scripts/smoke-test-runtime.ts`: **OK**
- `npm test` (Vitest): **29/29 arquivos, 99/99 testes PASS**
- `npm run typecheck` + `npm run lint` + `npm run build`: **0 erros**
- `agy-audit --changed --strict`: **ERRORS=0**

## Próximo Passo Atômico
Configurar as chaves reais em `.env.local`/Vercel seguindo `docs/go-live-sandbox-checklist.md`, validar visualmente em `localhost:3000` (Claro/Escuro/mobile) `/comprar`, `/termos`, `/privacidade`, `/`, `/desempenho`, `/configuracoes`, `/simulados`, `/afiliados` e `/admin/saques`, e executar a venda teste de R$ 95 via `/r/[code]` no Sandbox Asaas até o e-mail Resend.
