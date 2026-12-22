'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics/tracker';
import { formatCentsBRL } from '@/modules/commerce/pricing';

export interface CreatedPix {
  encodedImage: string;
  payload: string;
  expirationDate: string | null;
}

export interface CheckoutOrderState {
  orderId: string;
  status: string;
  billingType: 'PIX' | 'CREDIT_CARD';
  amountCents: number;
  discountCents: number;
  invoiceUrl: string | null;
  pix: CreatedPix | null;
}

export function CheckoutStatusPanel({
  order,
  copied,
  onCopyPix,
}: {
  order: CheckoutOrderState;
  copied: boolean;
  onCopyPix: () => void;
}) {
  if (order.status === 'paid') {
    return (
      <div className="space-y-4 py-4">
        <div className="flex items-center gap-2.5 text-[var(--success)]">
          <CheckCircle2 className="h-6 w-6" />
          <h2 className="font-display text-2xl font-bold uppercase">
            Pagamento confirmado
          </h2>
        </div>
        <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
          Sua licença de 12 meses está ativa. Enviamos uma confirmação para o e-mail da compra com link alternativo de ativação.
        </p>
        <Button asChild size="lg" className="w-full sm:w-auto" data-track="checkout_enter_after_paid">
          <Link href="/login">
            Entrar no PMBA90 com Google agora
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="tac-hud text-[var(--accent-ink)]">
        <span>[ Pedido aguardando pagamento ]</span>
        <span className="tac-hud-line" />
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      </div>

      {order.pix ? (
        <div className="flex flex-col sm:flex-row gap-5 items-center">
          <div className="border border-[var(--border-strong)] bg-white p-2 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/png;base64,${order.pix.encodedImage}`}
              alt="QR Code Pix"
              className="h-44 w-44"
            />
          </div>
          <div className="space-y-2 text-xs text-[var(--fg-muted)] leading-relaxed">
            <p className="font-semibold text-[var(--fg)] text-sm">
              Escaneie o QR Code no app do seu banco
            </p>
            <p>
              Valor:{' '}
              <strong className="font-mono text-[var(--fg)]">
                {formatCentsBRL(order.amountCents)}
              </strong>
            </p>
            <p>
              Assim que o Pix cair, esta tela libera automaticamente o botão de entrada.
            </p>
            <Button type="button" size="sm" variant="secondary" onClick={onCopyPix} data-track="checkout_copy_pix">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Código copiado!' : 'Copiar Pix copia-e-cola'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          <p className="text-[var(--fg-muted)]">
            Conclua o pagamento no ambiente seguro do Asaas e retorne aqui para liberar seu acesso automaticamente.
          </p>
          {order.invoiceUrl && (
            <Button
              asChild
              data-track="checkout_card_opened"
              onClick={() =>
                trackEvent('card_checkout_opened', {
                  value: order.amountCents / 100,
                  currency: 'BRL',
                })
              }
            >
              <a href={order.invoiceUrl} target="_blank" rel="noopener noreferrer">
                Abrir pagamento seguro (Asaas)
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
