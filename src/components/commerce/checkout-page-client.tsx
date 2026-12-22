'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics/tracker';
import { formatCentsBRL, formatCpfMask } from '@/modules/commerce/pricing';
import { cn } from '@/lib/utils';
import {
  CheckoutStatusPanel,
  type CheckoutOrderState,
} from './checkout-status-panel';

export function CheckoutPageClient({
  initialReferralCode,
  initialOrderId,
  listPriceCents,
  discountCents,
  amountCents,
  noAccess,
  signedInEmail,
  signedInName,
}: {
  initialReferralCode: string | null;
  initialOrderId: string | null;
  listPriceCents: number;
  discountCents: number;
  amountCents: number;
  noAccess: boolean;
  signedInEmail: string | null;
  signedInName: string | null;
}) {
  const [name, setName] = useState(signedInName ?? '');
  const [email, setEmail] = useState(signedInEmail ?? '');
  const [cpf, setCpf] = useState('');
  const [billingType, setBillingType] = useState<'PIX' | 'CREDIT_CARD'>('PIX');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const leadSentRef = useRef(false);
  const purchaseSentRef = useRef(false);
  const [order, setOrder] = useState<CheckoutOrderState | null>(
    initialOrderId
      ? {
          orderId: initialOrderId,
          status: 'pending',
          billingType: 'PIX',
          amountCents,
          discountCents,
          invoiceUrl: null,
          pix: null,
        }
      : null
  );

  useEffect(() => {
    trackEvent('view_offer', {
      value: amountCents / 100,
      currency: 'BRL',
      referral_applied: Boolean(initialReferralCode),
    });
  }, [amountCents, initialReferralCode]);

  useEffect(() => {
    if (order?.status === 'paid' && !purchaseSentRef.current) {
      purchaseSentRef.current = true;
      trackEvent(
        'purchase_confirmed',
        {
          value: order.amountCents / 100,
          currency: 'BRL',
          billing_type: order.billingType,
        },
        { eventId: order.orderId }
      );
    }
  }, [order]);

  useEffect(() => {
    if (!order || order.status === 'paid' || order.status === 'refunded' || order.status === 'canceled') {
      return;
    }
    let cancelled = false;
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/checkout/${encodeURIComponent(order.orderId)}`, {
          signal: AbortSignal.timeout(8_000),
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          status: string;
          amountCents: number;
          discountCents: number;
          invoiceUrl: string | null;
        };
        if (!cancelled) {
          setOrder((prev) =>
            prev
              ? {
                  ...prev,
                  status: data.status,
                  amountCents: data.amountCents,
                  discountCents: data.discountCents,
                  invoiceUrl: data.invoiceUrl ?? prev.invoiceUrl,
                }
              : prev
          );
        }
      } catch (pollErr) {
        if (!cancelled) {
          console.debug('[checkout-poll] transient error, retrying', pollErr);
        }
      }
    }, 3_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [order]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    trackEvent('begin_checkout', {
      value: amountCents / 100,
      currency: 'BRL',
      billing_type: billingType,
      referral_applied: Boolean(initialReferralCode),
    });
    try {
      const res = await fetch('/api/v1/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          cpf,
          billingType,
          referralCode: initialReferralCode ?? undefined,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await res.json()) as CheckoutOrderState & { error?: { message?: string } };
      if (!res.ok) {
        setError(data.error?.message ?? 'Não foi possível gerar a cobrança.');
        return;
      }
      setOrder(data);
      if (data.billingType === 'PIX') {
        trackEvent('pix_generated', { value: data.amountCents / 100, currency: 'BRL' });
      }
    } catch {
      setError('Tempo esgotado ao conectar com o pagamento. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyPix() {
    if (!order?.pix?.payload) return;
    await navigator.clipboard.writeText(order.pix.payload);
    setCopied(true);
    trackEvent('pix_copied', { value: order.amountCents / 100, currency: 'BRL' });
    window.setTimeout(() => setCopied(false), 2_200);
  }

  const benefits = [
    '1.550+ questões organizadas (provas oficiais + inéditas comentadas)',
    '30 simulados congelados no padrão da banca + diagnóstico E1–E9',
    '30 unidades didáticas completas com diagramas vetoriais e anotações',
    'Revisão espaçada FSRS por habilidade (inédita-first)',
    'Acesso por 12 meses + garantia legal de 7 dias (CDC art. 49)',
  ];

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--fg)] py-8 px-4 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="font-display text-lg font-bold tracking-tight uppercase">
            PMBA<span className="text-[var(--accent-ink)]">90</span>
          </Link>
          <Link
            href="/login"
            className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--accent-ink)] hover:underline"
          >
            Já tenho acesso → Entrar
          </Link>
        </div>

        <header className="tac-discipline-banner p-6 sm:p-8 space-y-3">
          <div className="tac-hud text-[#B6C2CA]">
            <span className="text-[#C5A462] font-bold">[ LICENÇA 12 MESES ]</span>
            <span>PAGAMENTO ÚNICO · SEM RECORRÊNCIA</span>
            <span className="flex-1 h-px bg-[#3B596C]" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#F1EFE7]">
            Acesso completo ao PMBA90
          </h1>
          <p className="text-sm text-[#DCE4E9] max-w-2xl">
            Liberação imediata via Pix ou Cartão pelo Asaas. Entre na plataforma com o mesmo Gmail informado no pagamento.
          </p>
        </header>

        {noAccess && (
          <div className="tac-callout-alert text-xs space-y-1">
            <p className="font-mono font-bold uppercase tracking-[0.1em] text-[var(--danger)]">
              {'//'} Licença pendente para esta conta
            </p>
            <p>
              Sua conta {signedInEmail ? <strong>{signedInEmail}</strong> : 'atual'} ainda não tem acesso ativo. Finalize abaixo ou{' '}
              <Link href="/ativar" className="font-semibold underline text-[var(--accent-ink)]">
                ative com o código recebido no e-mail
              </Link>{' '}
              caso tenha comprado com outro Gmail.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Resumo da oferta */}
          <section className="lg:col-span-5 border border-[var(--border)] bg-[var(--surface)] surface-panel p-6 space-y-5">
            <div className="space-y-1.5 border-b border-[var(--border)] pb-4">
              {initialReferralCode ? (
                <div className="inline-block bg-[var(--brand)] text-[#C5A462] font-mono text-[10px] font-bold uppercase tracking-[0.1em] px-2 py-0.5 tac-tag">
                  Indicação ativa: {initialReferralCode} (-{formatCentsBRL(discountCents)})
                </div>
              ) : (
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-ink)]">
                  Compra direta · Sem mensalidade
                </p>
              )}
              <div className="flex items-baseline gap-2.5 pt-1">
                {discountCents > 0 && (
                  <span className="font-mono text-sm text-[var(--fg-muted)] line-through">
                    {formatCentsBRL(listPriceCents)}
                  </span>
                )}
                <span className="font-display text-4xl font-bold text-[var(--fg)]">
                  {formatCentsBRL(amountCents)}
                </span>
              </div>
              <p className="text-xs text-[var(--fg-muted)]">
                Pagamento único · acesso válido por 12 meses.
              </p>
            </div>

            <ul className="tac-list space-y-2.5 text-xs leading-relaxed">
              {benefits.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <div className="tac-objective-strip text-xs space-y-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--accent-ink)]">
                [ Programa de indicação ]
              </p>
              <p>
                Ao entrar, gere seu link exclusivo. <strong>Indique 3 colegas</strong> (35% de comissão = R$ 33,25/venda após garantia D+8) e seu PMBA90 sai de graça.
              </p>
            </div>
          </section>

          {/* Checkout / Status */}
          <section className="lg:col-span-7 border border-[var(--border-strong)] bg-[var(--surface)] surface-panel p-6">
            {order ? (
              <CheckoutStatusPanel
                order={order}
                copied={copied}
                onCopyPix={() => void handleCopyPix()}
              />
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                <div className="tac-hud text-[var(--accent-ink)]">
                  <span>[ Seus dados de acesso ]</span>
                  <span className="tac-hud-line" />
                </div>

                <div className="space-y-1">
                  <label htmlFor="buyer-name" className="text-xs font-semibold">
                    Nome completo
                  </label>
                  <input
                    id="buyer-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full h-10 px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="buyer-email" className="text-xs font-semibold">
                    Gmail para login no PMBA90
                  </label>
                  <input
                    id="buyer-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => {
                      if (!leadSentRef.current && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
                        leadSentRef.current = true;
                        trackEvent('lead_interest', {
                          value: amountCents / 100,
                          currency: 'BRL',
                          referral_applied: Boolean(initialReferralCode),
                        });
                      }
                    }}
                    placeholder="seuemail@gmail.com"
                    className="w-full h-10 px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Use o mesmo Gmail com que fará login via Google. Se usar outro depois, enviaremos um link de ativação.
                  </p>
                </div>

                <div className="space-y-1">
                  <label htmlFor="buyer-cpf" className="text-xs font-semibold">
                    CPF (exigido pelo Asaas para emissão da cobrança)
                  </label>
                  <input
                    id="buyer-cpf"
                    type="text"
                    inputMode="numeric"
                    required
                    value={cpf}
                    onChange={(e) => setCpf(formatCpfMask(e.target.value))}
                    placeholder="000.000.000-00"
                    className="w-full h-10 px-3 border border-[var(--border-strong)] bg-[var(--bg)] font-mono text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold">Forma de pagamento</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      data-track="checkout_method_pix"
                      onClick={() => setBillingType('PIX')}
                      className={cn(
                        'flex items-center justify-center gap-2 border p-3 text-xs font-semibold cursor-pointer transition-colors',
                        billingType === 'PIX'
                          ? 'border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--fg)]'
                          : 'border-[var(--border)] text-[var(--fg-muted)]'
                      )}
                    >
                      <QrCode className="h-4 w-4" />
                      Pix (imediato)
                    </button>
                    <button
                      type="button"
                      data-track="checkout_method_card"
                      onClick={() => setBillingType('CREDIT_CARD')}
                      className={cn(
                        'flex items-center justify-center gap-2 border p-3 text-xs font-semibold cursor-pointer transition-colors',
                        billingType === 'CREDIT_CARD'
                          ? 'border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--fg)]'
                          : 'border-[var(--border)] text-[var(--fg-muted)]'
                      )}
                    >
                      <CreditCard className="h-4 w-4" />
                      Cartão
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-[var(--danger)] border-l-2 border-[var(--danger)] pl-2.5">
                    {error}
                  </p>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={submitting} data-track="checkout_submit">
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Gerando cobrança segura...
                    </>
                  ) : (
                    <>
                      Pagar {formatCentsBRL(amountCents)} via {billingType === 'PIX' ? 'Pix' : 'Cartão'}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" />
                  Processamento seguro via Asaas · Garantia legal de 7 dias
                </p>
                <p className="text-center text-[11px] text-[var(--fg-muted)] leading-relaxed">
                  Ao continuar, você concorda com os{' '}
                  <Link href="/termos" target="_blank" className="underline text-[var(--accent-ink)] hover:text-[var(--fg)]">
                    Termos de Uso e Reembolso (CDC)
                  </Link>{' '}
                  e a{' '}
                  <Link href="/privacidade" target="_blank" className="underline text-[var(--accent-ink)] hover:text-[var(--fg)]">
                    Política de Privacidade (LGPD)
                  </Link>
                  .
                </p>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
