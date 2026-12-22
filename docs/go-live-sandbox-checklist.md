# Checklist Go-Live Controlado — Asaas Sandbox → Produção

Use este roteiro enxuto ao preencher as variáveis reais em `.env.local` e na Vercel.

## 1. Variáveis de Ambiente Obrigatórias (`.env.local` e Vercel)
- `NEXT_PUBLIC_APP_URL` — URL pública sem barra final (ex.: `https://pmba90.com.br`)
- `ASAAS_ENV` — `sandbox` para o teste inicial → `production` após aprovar E2E
- `ASAAS_API_KEY` — chave do ambiente correspondente (Sandbox primeiro!)
- `ASAAS_WEBHOOK_TOKEN` — token aleatório forte (`openssl rand -hex 24`)
- `RESEND_API_KEY` + `RESEND_FROM_EMAIL` — remetente de domínio verificado
- `COMMERCE_PII_SALT` — salt aleatório forte para hash de CPF/IP
- `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_CLARITY_ID`, `META_CAPI_ACCESS_TOKEN`

## 2. Configurações de Painel Externo
1. **Asaas (Sandbox → Produção):** cadastrar webhook `POST https://<dominio>/api/webhooks/asaas` com o mesmo header `asaas-access-token = ASAAS_WEBHOOK_TOKEN` e habilitar eventos `PAYMENT_RECEIVED`, `PAYMENT_CONFIRMED`, `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `PAYMENT_CHARGEBACK_DISPUTE`, `PAYMENT_DELETED`.
2. **Resend:** verificar registros DNS **SPF / DKIM / DMARC** do domínio remetente.
3. **Meta Events Manager:** abrir a aba *Eventos de Teste* para confirmar deduplicação `event_id = order.id` (`Purchase` browser + CAPI com `em`, `fbp`, `fbc`).

## 3. Contas Antigas / Amigos Beta (Opcional)
Nenhuma conta antiga ganha acesso automático. Para liberar amigos específicos por 12 meses sem criar pedido fictício:
```powershell
npx tsx scripts/grant-courtesy-access.ts --emails "amigo1@gmail.com,amigo2@gmail.com" --days 365 --note "beta-founder" --dry-run
# Confirmado o dry-run, remova --dry-run
```

## 4. Smoke Test Automatizado (com servidor no ar)
```powershell
agy-run npx tsx scripts/smoke-test-runtime.ts --with-http
```
Deve validar: gate `none → active_grant → revoked`, `200` em `/comprar`, `/termos`, `/privacidade`, `307 /comprar` em `/r/__smoke_invalid_ref__`, `401 JSON` em `POST /api/webhooks/asaas` e `401` em `/api/v1/analytics/overview`.

## 5. Venda Teste Ponta a Ponta no Sandbox (R$ 95,00)
1. Abrir `/r/<codigo_afiliado>` → confirmar desconto bilateral `R$ 115,00 → R$ 95,00` e cookie `pmba90_ref`.
2. Comprar via **Pix** (e repetir via **Cartão**) com e-mail real de teste.
3. Confirmar pagamento no painel Asaas Sandbox.
4. Validar:
   - Tela de checkout muda para **pago** (polling 3s) e e-mail Resend cai na caixa de entrada com link `/ativar?token=...`.
   - Login com e-mail diferente ativa normalmente via `/ativar`.
   - `/afiliados` registra comissão `pending` (`R$ 33,25`, liberação D+8).
   - `/admin/saques` permite aprovar/dar baixa em saque de teste.
   - Evento `Purchase` aparece deduplicado no GTM / Meta Events Manager.

## 6. Isca de Distribuição para Afiliados (Alavanca 80/20)
```powershell
python scripts/generate_apostila.py --unit UNIT-PORT-01
```
Entregar a amostra gratuita da Unidade 01 nos grupos de WhatsApp acompanhada do link `/r/<codigo>` (R$ 20 de desconto).
