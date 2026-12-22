# PMBA 90 — Memória Média (Roadmap & Estado dos Ciclos)

## Marcos Concluídos
- **Blueprint Técnico 01:** ADRs 001–006, diagramas, ERD e contratos em `docs/blueprint-tecnico-01.md`.
- **Milestone 1 + Acervo + Banco Comentado + 30 Simulados (`f4d791c`):** Next.js 16.5.2, Neon + Drizzle, `ts-fsrs` (`FSRS-6`), 1.550 questões e 30 simulados congelados (`2.308` itens).
- **Onda A (`98e45bc`):** `/storage/` fora do repo, smoke test E2E, `contextText` de Português (`pua_left=0`) e `question_reports`.
- **Onda B — BIPL v1.0 (`816e78d`):** 6 tabelas comportamentais, motores puros e `/api/v1/behavior/**`.
- **Onda C (`13fbc7a`..`9bec3ab`):** integridade `KNOWN_RANGES`, missão semanal ISO, Briefing Diário + 60 citações, 18 patentes PMBA com insígnias vetoriais, migração Clerk (`/__clerk` proxy), widescreen `1440px`, dock pill único e `/configuracoes`.
- **Onda D (`ebd0412`..`83628fa`):** Biblioteca Didática, `30` unidades publicadas (`data/library/units/*.json`), `41` vídeos, `10` canais, `6` fichas de repertório, `DailyStudyStudio`, `/estudar`, `user_study_annotations` (grifo/sublinhado/marcação/comentário) e cronograma adaptativo.
- **Onda E — Motor de Apostilas PDF PMBA90 & Estética Editorial (não commitada sobre `9bec3ab`):**
  - Portado e evoluído para identidade PMBA90 em `scripts/pdf_engine/` + `scripts/generate_apostila.py` + `docs/editorial-design-system.md`.
  - `4` ativos públicos em `public/editorial/` (`mapa-biomas-brasil.png`, `mapa-bahia-meso.png`, `historia-2-de-julho.jpg`, `brasao-pmba.png`).
  - `30` diagramas SVG dual-target (`PDF_PALETTE` / `WEB_PALETTE` com IDs de `<marker>` únicos), exportados para `data/library/unit-visuals.json` (`27` unidades, `32` recursos visuais) e renderizados em `unit-visual-plates.tsx`.
  - `storage/apostilas/PMBA90_Apostila_Completa.pdf` compilado e validado visualmente (**125 págs**, `3194.4 KB`, `79` exercícios, `33` figuras, Sumário 2-pass em 1 pág, Briefing em 1 pág, zero tint rosa / zero marca externa).
  - `globals.css` + `Card`/`Badge`/`Button` atualizados para `rounded-none`, chanfros 45°, HUD e `@media print`.
- **Onda F — Produto Real: Asaas v3 + Afiliados + Admin Saques + Analytics (não commitada sobre `9bec3ab`):**
  - **Fase 1:** `src/db/schema/commerce.ts` (`+7` tabelas aplicadas no Neon via `drizzle-kit push` → **48 tabelas ativas**), `asaas-client.ts`, `email-service.ts` (Resend), `entitlement-service.ts`, `order-service.ts`, `webhook-service.ts`, `/comprar`, `/ativar`, `/api/v1/checkout/**`, `/api/webhooks/asaas`, `/api/v1/access/claim` e gate `requireSession()` + `AppLayout`.
  - **Fase 2:** `affiliate-rules.ts`, `affiliate-service.ts` (D+8, 35%, anti-double-spend transacional), `/r/[code]` (cookie `pmba90_ref` 30d + log de clique), `/api/v1/affiliates/**` e `/afiliados` integrado na aba Carreira.
  - **Fase 3:** `/admin/saques` + `/api/v1/admin/payouts/**` (`approve_pay` Asaas Pix, `mark_paid`, `reject`), `ShareCardModal` com link de afiliado (`use-affiliate-referral-url.ts`), stack **GTM + Meta Pixel + Microsoft Clarity + Meta CAPI** (`src/lib/analytics/tracker.ts`, `analytics-observer.tsx`, `analytics-scripts.tsx`, `meta-capi.ts`).

## Lições Aprendidas (Não Repetir)
- `importQuestionBundle` exige batch inserts (chunks de 50) no Neon HTTP.
- Na compilação PDF, `@fontsource` separa `latin` e `latin-ext`; embutir ambos em base64 e converter `.woff2 → .ttf` via `fontTools` em `tmp_dir` para o carimbo HUD no PyMuPDF.
- Capas/brasões no PDF devem ser JPEGs RGB 100% opacos (sem gradiente CSS / `rgba()` / `SMask`) para evitar tint rosa.
- `useSearchParams()` em componente global (`AnalyticsObserver`) exige `<Suspense fallback={null}>` para não quebrar rotas estáticas no `next build`.
- `agy-audit` exige `AbortSignal.timeout()` em todo `fetch()` e tratamento explícito em blocos `catch`.

## Dívidas Abertas & Próximo Ciclo
- **Git:** árvore com `54` itens modificados/untracked das Ondas E e F sobre `9bec3ab` aguardando commits semânticos.
- **Ativação em produção/Sandbox:** preencher env vars reais em `.env.local` e Vercel (`ASAAS_*`, `RESEND_*`, `COMMERCE_PII_SALT`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_CLARITY_ID`, `META_CAPI_ACCESS_TOKEN`), configurar webhook Asaas (`.../api/webhooks/asaas`) e rodar compra teste ponta a ponta no Sandbox (Pix + Cartão + webhook + e-mail Resend + `/r/[code]` + `/afiliados` + `/admin/saques`).
- **Smoke test / Legal:** atualizar `scripts/smoke-test-runtime.ts` para garantir `access_grant` (ou role `admin`) após o novo gate `requireSession()`; criar páginas `/termos` e `/privacidade` (incluindo política CDC 7 dias) linkadas no `/comprar`.
- **Qualidade de código pré-existente:** 8 WARNs no `agy-audit` em `daily-study-studio.tsx`, `study-unit-reader.tsx` e `annotated-lesson-blocks.tsx` (`SLOP-002` >300L e `RES-001` `fetch` sem timeout).
- **Acervo & fontes:** `21` fontes `unavailable` + `3` `manual_required` (Planalto/LegislaBahia/OHCHR/IBGE); recortar 4 imagens IBFC (`2020 Q10`, `2017 Q7–Q9`); conferir gabaritos `draft` (`FCC 2009`, `Pós-Edital 2023`); OCR `FCC 2012`; comentários das 232 questões oficiais.
