# PMBA 90 — Memória Média (Roadmap & Estado dos Ciclos)

## Marcos Concluídos
- **Blueprint Técnico 01:** ADRs 001–006, diagramas, ERD e contratos em `docs/blueprint-tecnico-01.md`.
- **Milestone 1 + Acervo + Banco Comentado + 30 Simulados (`f4d791c`):** Next.js 16.5.2, Neon + Drizzle, `ts-fsrs` (`FSRS-6`), 1.550 questões e 30 simulados congelados (`2.308` itens).
- **Onda A (`98e45bc`):** `/storage/` fora do repo, smoke test E2E, `contextText` de Português (`pua_left=0`) e `question_reports`.
- **Onda B — BIPL v1.0 (`816e78d`):** 6 tabelas comportamentais, motores puros e `/api/v1/behavior/**`.
- **Onda C (`13fbc7a`..`9bec3ab`):** integridade `KNOWN_RANGES`, missão semanal ISO, Briefing Diário + 60 citações, 18 patentes PMBA com insígnias vetoriais, migração Clerk (`/__clerk` proxy), widescreen `1440px`, dock pill único e `/configuracoes`.
- **Onda D (`ebd0412`..`83628fa`):** Biblioteca Didática, `30` unidades publicadas (`data/library/units/*.json`), `41` vídeos, `10` canais, `6` fichas de repertório, `DailyStudyStudio`, `/estudar`, `user_study_annotations` (grifo/sublinhado/marcação/comentário) e cronograma adaptativo.
- **Onda E — Motor de Apostilas PDF PMBA90 & Estética Editorial (`e4cf725`):**
  - Portado e evoluído para identidade PMBA90 em `scripts/pdf_engine/` + `scripts/generate_apostila.py` + `docs/editorial-design-system.md`.
  - `4` ativos públicos em `public/editorial/` (`mapa-biomas-brasil.png`, `mapa-bahia-meso.png`, `historia-2-de-julho.jpg`, `brasao-pmba.png`).
  - `30` diagramas SVG dual-target (`PDF_PALETTE` / `WEB_PALETTE` com IDs de `<marker>` únicos), exportados para `data/library/unit-visuals.json` (`27` unidades, `32` recursos visuais) e renderizados em `unit-visual-plates.tsx`.
  - `storage/apostilas/PMBA90_Apostila_Completa.pdf` compilado e validado visualmente (**125 págs**, `3194.4 KB`, `79` exercícios, `33` figuras, Sumário 2-pass em 1 pág, Briefing em 1 pág, zero tint rosa / zero marca externa).
  - `globals.css` + `Card`/`Badge`/`Button` atualizados para `rounded-none`, chanfros 45°, HUD e `@media print`.
- **Onda F — Produto Real: Asaas v3 + Afiliados + Admin Saques + Analytics (`4e3336a` + `d52a365`):**
  - **Fase 1:** `src/db/schema/commerce.ts` (`+7` tabelas aplicadas no Neon via `drizzle-kit push` → **48 tabelas ativas**), `asaas-client.ts`, `email-service.ts` (Resend), `entitlement-service.ts`, `order-service.ts`, `webhook-service.ts`, `/comprar`, `/ativar`, `/api/v1/checkout/**`, `/api/webhooks/asaas`, `/api/v1/access/claim` e gate `requireSession()` + `AppLayout`.
  - **Fase 2:** `affiliate-rules.ts`, `affiliate-service.ts` (D+8, 35%, anti-double-spend transacional), `/r/[code]` (cookie `pmba90_ref` 30d + log de clique), `/api/v1/affiliates/**` e `/afiliados` integrado na aba Carreira.
  - **Fase 3:** `/admin/saques` + `/api/v1/admin/payouts/**` (`approve_pay` Asaas Pix, `mark_paid`, `reject`), `ShareCardModal` com link de afiliado (`use-affiliate-referral-url.ts`), stack **GTM + Meta Pixel + Microsoft Clarity + Meta CAPI** (`src/lib/analytics/tracker.ts`, `analytics-observer.tsx`, `analytics-scripts.tsx`, `meta-capi.ts`).
  - **Hardening Go-Live (`d52a365`):** páginas legais `/termos` e `/privacidade` (LGPD + CDC 7d) linkadas no `/comprar`, captura opcional `_fbp`/`_fbc` em `orders` → Meta CAPI (`meta-capi.test.ts`), `access_grants.grant_source` (`purchase | courtesy`) com `order_id` nullable, script idempotente `scripts/grant-courtesy-access.ts`, `scripts/smoke-test-runtime.ts` atualizado para Clerk + gate + `/r/[code]` + webhook `401`, e `docs/go-live-sandbox-checklist.md`.
- **Onda G — Regiões de Classificação PMBA, Corte Híbrido & Motor de Prontidão:**
  - `competition_regions` + `regional_cutoffs` em `src/db/schema/competitions.ts` (`+2` tabelas no Neon → **50 tabelas ativas**) e `target_region_code`/`target_gender`/`target_modality` em `user_study_profiles`.
  - Dataset `data/seed/pmba-regional-cutoffs.json` + seed idempotente `scripts/seed-regional-cutoffs.ts` (`npm run db:seed:regions`: **9 regiões × 4 recortes = 36 registros**).
  - Motor puro `src/modules/behavior/regional-readiness.ts` (`+regional-readiness.test.ts`): calibração híbrida com gatilho `N >= 15` (0% abaixo de 15 → 10–30% sobre `P75` da turma), veredito de 5 estados, checklist de gates reais e Top 5 pontos recuperáveis (`E1`–`E9` + CTAs `/estudar/[slug]` e `/pratica`).
  - Queries de coorte anônima `regional-queries.ts` (`percentile_cont`), APIs `/api/v1/behavior/{regional-cutoffs,target-region}`, e integração em `/desempenho`, Home (`/`), `/configuracoes` e `/simulados` (`ExamRunner` + histórico).

## Lições Aprendidas (Não Repetir)
- `importQuestionBundle` exige batch inserts (chunks de 50) no Neon HTTP.
- Na compilação PDF, `@fontsource` separa `latin` e `latin-ext`; embutir ambos em base64 e converter `.woff2 → .ttf` via `fontTools` em `tmp_dir` para o carimbo HUD no PyMuPDF.
- Capas/brasões no PDF devem ser JPEGs RGB 100% opacos (sem gradiente CSS / `rgba()` / `SMask`) para evitar tint rosa.
- `useSearchParams()` em componente global (`AnalyticsObserver`) exige `<Suspense fallback={null}>` para não quebrar rotas estáticas no `next build`.
- `agy-audit` exige `AbortSignal.timeout()` em todo `fetch()` e tratamento explícito em blocos `catch`.

## Dívidas Abertas & Próximo Ciclo
- **Ativação em produção/Sandbox:** preencher env vars reais em `.env.local` e Vercel (`ASAAS_*`, `RESEND_*`, `COMMERCE_PII_SALT`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_CLARITY_ID`, `META_CAPI_ACCESS_TOKEN`), seguir `docs/go-live-sandbox-checklist.md` (webhook Asaas, Resend SPF/DKIM/DMARC, compra teste R$ 95 via `/r/[code]`, comissão D+8, `/admin/saques`, Meta Test Events) e rodar `smoke-test-runtime.ts --with-http` em produção/localhost.
- **Modularização futura:** `regional-readiness.ts` (457L) e arquivos antigos (`behavior-service.ts`, `performance-center.tsx`, `command-center.tsx`, `settings-panel.tsx`, `exam-runner.tsx`, `simulados/page.tsx`) acumulam WARNs `SLOP-002`/`RES-001` no `agy-audit` (`ERRORS=0`).
- **Acervo & fontes:** `21` fontes `unavailable` + `3` `manual_required` (Planalto/LegislaBahia/OHCHR/IBGE); recortar 4 imagens IBFC (`2020 Q10`, `2017 Q7–Q9`); conferir gabaritos `draft` (`FCC 2009`, `Pós-Edital 2023`); OCR `FCC 2012`; comentários das 232 questões oficiais.
