# PMBA 90 — Memória Curta (Foco Imediato)

## Foco Atual
Ondas **E** (Motor de Apostilas PDF PMBA90 + Estética Editorial) e **F** (Asaas v3 + Afiliados + Admin Saques + GTM/Meta Pixel/Clarity/CAPI) implementadas e verificadas com build verde. **Árvore ainda não commitada** (`HEAD: 9bec3ab` + `54` arquivos modificados/novos).

## Feito Nesta Sessão
- **Onda E:** ativos públicos em `public/editorial/`, `docs/editorial-design-system.md`, `globals.css` + primitivos `rounded-none`, `scripts/pdf_engine/` + `scripts/generate_apostila.py`, `30` diagramas SVG dual-target, `data/library/unit-visuals.json` (`27` unidades / `32` figuras), `unit-visual-plates.tsx`, upgrade visual de `/estudar`, `/estudar/[slug]` e `DailyStudyStudio`, e piloto `storage/apostilas/PMBA90_Apostila_Completa.pdf` (`125` págs, QA visual PNGs `1–5` aprovado).
- **Onda F — Fase 1 (Caixa + Acesso):** `src/db/schema/commerce.ts` (`+7` tabelas, **48 ativas** no Neon), `pricing.ts`, `crypto-utils.ts`, `commerce-config.ts`, `asaas-client.ts`, `email-service.ts`, `entitlement-service.ts`, `order-service.ts`, `webhook-service.ts`, gate `requireSession()` + `AppLayout`, `/comprar`, `/ativar`, `/api/v1/checkout/**`, `/api/webhooks/asaas`, `/api/v1/access/claim`.
- **Onda F — Fase 2 (Afiliados):** `affiliate-rules.ts`, `affiliate-service.ts` (35%, D+8, saque Pix mín. R$ 50 transacional), `/r/[code]` (`pmba90_ref` 30d), `/api/v1/affiliates/**` e `/afiliados` integrado na aba Carreira.
- **Onda F — Fase 3 (Admin + Viral + Analytics):** `createAsaasPixTransfer`, `admin-commerce-service.ts`, `/admin/saques` + `/api/v1/admin/payouts/**`, link de afiliado no `ShareCardModal` (`use-affiliate-referral-url.ts`), **GTM + Meta Pixel + Clarity + Meta CAPI** (`tracker.ts`, `analytics-observer.tsx`, `analytics-scripts.tsx`, `meta-capi.ts`).

## Status de Verificação
- `python -m unittest discover -s scripts/pdf_engine -v`: **5/5 OK** (`4,96s`)
- `PMBA90_Apostila_Completa.pdf`: **125 págs**, `3194.4 KB`, `79` exercícios, `33` figuras, Sumário 2-pass em 1 pág
- `drizzle-kit push` (Neon): **`[✓] Changes applied`** (`48` tabelas ativas)
- `npm test` (Vitest): **27/27 arquivos, 90/90 testes PASS**
- `npm run typecheck` + `npm run lint` + `npm run build`: **0 erros, 0 warnings**
- `agy-audit --changed --strict`: **ERRORS=0** (8 WARNs pré-existentes em `src/components/library/*`)
- **Git:** `HEAD` em `9bec3ab` (`54` itens modificados/untracked pendentes de commit).

## Próximo Passo Atômico
Configurar as chaves reais (Asaas Sandbox, Resend, GTM, Meta Pixel/CAPI, Clarity) em `.env.local`/Vercel, criar páginas mínimas `/termos` e `/privacidade` (CDC 7d), testar ponta a ponta uma venda no Sandbox do Asaas (incluindo `/r/[code]`, webhook, `/afiliados` e `/admin/saques`) e commitar as Ondas E e F em commits semânticos.
