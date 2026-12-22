# PMBA 90 — Inteligência Crítica do Projeto

## Coerência Produto × Código
- O PMBA90 fechou a transição de protótipo de estudo para **produto comercializável completo**: motor editorial próprio (PDF 125 págs + 30 diagramas SVG dual-target), checkout Asaas v3 (Pix/Cartão), gate real de acesso (`access_grants` 12 meses), afiliados sem atrito de KYC (`35%`, D+8, meta "3 vendas = app grátis", desconto bilateral `R$ 115 → R$ 95`), admin de saques e rastreamento GTM/Meta Pixel/Clarity/CAPI com deduplicação `event_id`.
- A estética unificada (`#182D3B` / `#0E1B24` / `#F1EFE7` / `#C5A462` / `#7A5E1A`, `rounded-none`, chanfros 45°) agora governa simultaneamente o app Web, a impressão do navegador e as apostilas em PDF.

## Pontos Cegos & Riscos Silenciosos
1. **Fluxo comercial ainda não testado contra APIs reais (Sandbox Asaas + Resend + Meta CAPI):** código, `/termos`, `/privacidade`, `_fbp`/`_fbc`, script de cortesia e smoke Clerk/gate já estão prontos (`d52a365`). Falta apenas preencher chaves em `.env.local`/Vercel e validar na prática: (a) QR Code Pix real do Asaas Sandbox, (b) disparo do webhook `PAYMENT_RECEIVED`, (c) entrega Resend (SPF/DKIM/DMARC), (d) deduplicação `Purchase` no Meta Events Manager e (e) `POST /transfers` no Asaas Sandbox.
2. **Cortes objetivos derivados da nota final homologada:** `regional_cutoffs` armazena `data_confidence = 'derived_from_homologated'` com aviso transparente na UI; se o edital oficial publicar tabelas isoladas de corte objetivo da cláusula de barreira por polo/cota, atualizar `data/seed/pmba-regional-cutoffs.json` e rodar `npm run db:seed:regions`.
3. **Validação visual humana pendente em `localhost:3000`:** `/estudar`, `/estudar/[slug]`, `/comprar`, `/termos`, `/privacidade`, `/`, `/desempenho`, `/configuracoes`, `/simulados`, `/afiliados` e `/admin/saques`.
4. **Dívidas pré-existentes:** `WARNs` do `agy-audit` (`SLOP-002` >300L e `RES-001` `fetch` sem timeout em arquivos maiores), `21` fontes `unavailable` + `3` `manual_required`, 4 imagens visuais IBFC, gabaritos `draft` (`FCC 2009`, `Pós-Edital 2023`), OCR `FCC 2012` e comentários das 232 oficiais.

## Trade-offs & Dissonâncias Assumidas
- **Ledger próprio + Pix manual/Asaas Transfer em vez de Split nativo Asaas:** evita KYC bancário para o aluno-afiliado (preserva ativação) e protege contra estornos CDC de 7 dias; exige operação no `/admin/saques` nas primeiras dezenas de vendas.
- **Promoção D+8 sob demanda (`promoteMaturedCommissions`):** elimina cron externo na leitura/saque; o único atraso possível é a data de envio de e-mail se houvesse aviso de "saldo liberado" (não implementado).
- **Licença de 12 meses (`365d`):** protege margem futura caso Tutor IA/LLM seja ativado.
- **Meta CAPI com hash de e-mail (`em`) + `fbp`/`fbc` opcionais:** melhora Match Quality (EMQ) mesmo com webhook server-to-server assíncrono do Asaas.
- **Corte regional híbrido (`N >= 15`):** evita inventar concorrentes/métricas no cold start; exibe sempre âncora histórica e pulso da turma (`P50`/`P75`/`P90`) lado a lado com teto de `30%`.
- **Apostila `storage/apostilas/PMBA90_Apostila_Completa.pdf` fora do Git:** artefato local regenerável via `npm run apostila:build`.

## Alavancas 80/20
1. **Smoke E2E no Asaas Sandbox + Meta Test Events + commit semântico + deploy Vercel:** libera o caixa real para os primeiros 10 compradores quentes com botão "Indique 3 e estude de graça" ligado no Dia 1.
2. **Páginas `/termos` + `/privacidade` + salvar `fbp`/`fbc` em `orders`:** blinda LGPD/CDC e sobe a qualidade de correspondência (EMQ) do Meta Ads antes de escalar verba.
3. **Caderno PDF gratuito (Unidade 01 Português + Raio-X) via `scripts/generate_apostila.py --unit UNIT-PORT-01`:** isca de alto valor para os afiliados distribuírem em grupos de WhatsApp com o link `/r/[code]`.
