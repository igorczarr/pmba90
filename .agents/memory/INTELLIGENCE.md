# PMBA 90 — Inteligência Crítica do Projeto

## Coerência Produto × Código
- O PMBA90 fechou a transição de protótipo de estudo para **produto comercializável completo**: motor editorial próprio (PDF 125 págs + 30 diagramas SVG dual-target), checkout Asaas v3 (Pix/Cartão), gate real de acesso (`access_grants` 12 meses), afiliados sem atrito de KYC (`35%`, D+8, meta "3 vendas = app grátis", desconto bilateral `R$ 115 → R$ 95`), admin de saques e rastreamento GTM/Meta Pixel/Clarity/CAPI com deduplicação `event_id`.
- A estética unificada (`#182D3B` / `#0E1B24` / `#F1EFE7` / `#C5A462` / `#7A5E1A`, `rounded-none`, chanfros 45°) agora governa simultaneamente o app Web, a impressão do navegador e as apostilas em PDF.

## Pontos Cegos & Riscos Silenciosos
1. **Árvore não commitada com 54 arquivos (`HEAD: 9bec3ab`):** misturar Onda E (editorial/PDF) e Onda F (comércio/afiliados/analytics) em um único commit ou deixar sem commit em risco antes de mexer em env/deploy aumenta chance de regressão. Separar em commits semânticos antes do deploy.
2. **Fluxo comercial ainda não testado contra APIs reais (Sandbox Asaas + Resend + Meta CAPI):** os testes unitários cobrem regras puras, CPF, webhook token e tracker, mas ainda falta validar na prática: (a) QR Code Pix real do Asaas Sandbox, (b) disparo do webhook `PAYMENT_RECEIVED` passando pelo túnel/Vercel sem bloqueio do Clerk/proxy, (c) entrega do e-mail Resend (SPF/DKIM/DMARC do domínio), (d) evento `Purchase` deduplicado no Meta Events Manager e (e) `POST /transfers` no Asaas Sandbox.
3. **Ausência de `/termos`, `/privacidade` e política de reembolso CDC no `/comprar`:** obrigatório antes de rodar tráfego pago no Meta Ads (risco de reprovação de anúncio e fricção jurídica LGPD/CDC).
4. **Risco de `smoke-test-runtime.ts` quebrar com o novo gate `requireSession()`:** contas `candidate` sem `access_grant` ativo agora recebem `402 ACCESS_REQUIRED` em `/api/v1/*` e redirect para `/comprar?sem-acesso=1` em `AppLayout`.
5. **Dívidas pré-existentes:** `8` WARNs do `agy-audit` em `daily-study-studio.tsx`, `study-unit-reader.tsx` e `annotated-lesson-blocks.tsx` (`SLOP-002` >300L e `RES-001` `fetch()` sem timeout); `21` fontes `unavailable` + `3` `manual_required`; 4 imagens visuais IBFC; gabaritos `draft` (`FCC 2009`, `Pós-Edital 2023`); OCR `FCC 2012`; comentários das 232 oficiais.
6. **Validação visual humana pendente em `localhost:3000`:** `/estudar`, `/estudar/[slug]` (Claro/Escuro/mobile + seleção por toque), `/comprar`, `/afiliados` e `/admin/saques`.

## Trade-offs & Dissonâncias Assumidas
- **Ledger próprio + Pix manual/Asaas Transfer em vez de Split nativo Asaas:** evita KYC bancário para o aluno-afiliado (preserva ativação) e protege contra estornos CDC de 7 dias; exige operação no `/admin/saques` nas primeiras dezenas de vendas.
- **Promoção D+8 sob demanda (`promoteMaturedCommissions`):** elimina cron externo na leitura/saque; o único atraso possível é a data de envio de e-mail se houvesse aviso de "saldo liberado" (não implementado).
- **Licença de 12 meses (`365d`):** protege margem futura caso Tutor IA/LLM seja ativado.
- **Meta CAPI com hash de e-mail (`em`) apenas:** não envia `ip`/`ua`/`fbp`/`fbc` do comprador porque o webhook do Asaas é assíncrono server-to-server; para melhorar Match Quality no Meta Ads no futuro, salvar `fbp`/`fbc` na tabela `orders` no checkout.
- **Apostila `storage/apostilas/PMBA90_Apostila_Completa.pdf` fora do Git:** artefato local regenerável via `npm run apostila:build`.

## Alavancas 80/20
1. **Smoke E2E no Asaas Sandbox + Meta Test Events + commit semântico + deploy Vercel:** libera o caixa real para os primeiros 10 compradores quentes com botão "Indique 3 e estude de graça" ligado no Dia 1.
2. **Páginas `/termos` + `/privacidade` + salvar `fbp`/`fbc` em `orders`:** blinda LGPD/CDC e sobe a qualidade de correspondência (EMQ) do Meta Ads antes de escalar verba.
3. **Caderno PDF gratuito (Unidade 01 Português + Raio-X) via `scripts/generate_apostila.py --unit UNIT-PORT-01`:** isca de alto valor para os afiliados distribuírem em grupos de WhatsApp com o link `/r/[code]`.
