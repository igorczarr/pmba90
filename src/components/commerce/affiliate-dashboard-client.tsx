'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  MessageCircle,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics/tracker';
import {
  buildWhatsAppReferralText,
  type PixKeyType,
} from '@/modules/commerce/affiliate-rules';
import type { AffiliateDashboardDTO } from '@/modules/commerce/affiliate-service';
import { formatCentsBRL } from '@/modules/commerce/pricing';
import { AffiliateSalesTable } from './affiliate-sales-table';

const PIX_TYPE_OPTIONS: Array<{ value: PixKeyType; label: string }> = [
  { value: 'cpf', label: 'CPF' },
  { value: 'email', label: 'E-mail' },
  { value: 'phone', label: 'Telefone' },
  { value: 'random', label: 'Chave aleatória' },
  { value: 'cnpj', label: 'CNPJ' },
];

export function AffiliateDashboardClient({
  initialData,
}: {
  initialData: AffiliateDashboardDTO;
}) {
  const [data, setData] = useState(initialData);
  const [customCode, setCustomCode] = useState('');
  const [pixType, setPixType] = useState<PixKeyType>(
    initialData.activated && initialData.affiliate.pixKeyType
      ? initialData.affiliate.pixKeyType
      : 'cpf'
  );
  const [pixKey, setPixKey] = useState(
    initialData.activated && initialData.affiliate.pixKey
      ? initialData.affiliate.pixKey
      : ''
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [copiedField, setCopiedField] = useState<'link' | 'wa' | null>(null);

  async function refreshDashboard() {
    const res = await fetch('/api/v1/affiliates/me', {
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    });
    if (res.ok) {
      const next = (await res.json()) as AffiliateDashboardDTO;
      setData(next);
    }
  }

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    setBusy('activate');
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/affiliates/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customCode: customCode.trim() || undefined,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await res.json()) as AffiliateDashboardDTO & {
        error?: { message?: string };
      };
      if (!res.ok) {
        setFeedback({ kind: 'err', msg: json.error?.message ?? 'Falha ao ativar link.' });
        return;
      }
      setData(json);
      if (json.activated) {
        trackEvent('affiliate_activated', { code: json.affiliate.code });
      }
      setFeedback({ kind: 'ok', msg: 'Seu link de afiliado está ativo!' });
    } catch {
      setFeedback({ kind: 'err', msg: 'Tempo esgotado. Tente novamente.' });
    } finally {
      setBusy(null);
    }
  }

  async function handleSavePix(e: React.FormEvent) {
    e.preventDefault();
    setBusy('pix');
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/affiliates/pix', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pixKeyType: pixType, pixKey }),
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await res.json()) as {
        updated?: boolean;
        error?: { message?: string };
      };
      if (!res.ok) {
        setFeedback({ kind: 'err', msg: json.error?.message ?? 'Chave Pix inválida.' });
        return;
      }
      await refreshDashboard();
      setFeedback({ kind: 'ok', msg: 'Chave Pix salva com sucesso.' });
    } catch {
      setFeedback({ kind: 'err', msg: 'Tempo esgotado ao salvar chave Pix.' });
    } finally {
      setBusy(null);
    }
  }

  async function handleRequestPayout() {
    setBusy('payout');
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/affiliates/payouts', {
        method: 'POST',
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await res.json()) as {
        amountCents?: number;
        error?: { message?: string };
      };
      if (!res.ok) {
        setFeedback({
          kind: 'err',
          msg: json.error?.message ?? 'Não foi possível solicitar o saque.',
        });
        return;
      }
      await refreshDashboard();
      setFeedback({
        kind: 'ok',
        msg: `Saque de ${formatCentsBRL(json.amountCents ?? 0)} solicitado!`,
      });
    } catch {
      setFeedback({ kind: 'err', msg: 'Tempo esgotado ao solicitar saque.' });
    } finally {
      setBusy(null);
    }
  }

  async function handleCopy(text: string, field: 'link' | 'wa') {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    trackEvent('affiliate_link_copied', { format: field });
    window.setTimeout(() => setCopiedField(null), 2_000);
  }

  if (!data.activated) {
    return (
      <div className="space-y-6 animate-enter">
        <header className="tac-discipline-banner p-6 space-y-2.5">
          <div className="tac-hud text-[#B6C2CA]">
            <span className="text-[#C5A462] font-bold">[ PROGRAMA DE AFILIADOS ]</span>
            <span>35% DE COMISSÃO · R$ 33,25 / VENDA</span>
            <span className="flex-1 h-px bg-[#3B596C]" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#F1EFE7]">
            Indique 3 colegas e seu PMBA90 sai de graça
          </h1>
          <p className="text-sm text-[#DCE4E9] max-w-2xl">
            Quem entra pelo seu link paga <strong>{formatCentsBRL(data.offer.referralPriceCents)}</strong> em vez de{' '}
            {formatCentsBRL(data.offer.directPriceCents)}. Você recebe <strong>{data.offer.commissionPct}%</strong> por venda confirmada (liberação após garantia CDC D+{data.offer.holdDays}, saque Pix a partir de {formatCentsBRL(data.offer.minPayoutCents)}).
          </p>
        </header>

        <form
          onSubmit={(e) => void handleActivate(e)}
          className="max-w-xl border border-[var(--border-strong)] bg-[var(--surface)] surface-panel p-6 space-y-4"
        >
          <div className="space-y-1">
            <label htmlFor="custom-ref-code" className="text-xs font-semibold">
              Seu código personalizado (opcional)
            </label>
            <input
              id="custom-ref-code"
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="ex.: igor-pmba (ou deixe em branco para gerar automático)"
              className="w-full h-10 px-3 border border-[var(--border-strong)] bg-[var(--bg)] font-mono text-xs focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {feedback && (
            <p className={`text-xs ${feedback.kind === 'err' ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`}>
              {feedback.msg}
            </p>
          )}

          <Button type="submit" disabled={busy === 'activate'} data-track="affiliate_activate">
            {busy === 'activate' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            Ativar meu link de afiliado
          </Button>
        </form>
      </div>
    );
  }

  const { affiliate, balances } = data;
  const pct = Math.min(100, Math.round((balances.confirmedSalesCount / balances.freeAppTarget) * 100));

  return (
    <div className="space-y-6 animate-enter">
      {/* Banner com link */}
      <header className="tac-discipline-banner p-5 sm:p-6 space-y-4">
        <div className="tac-hud text-[#B6C2CA]">
          <span className="text-[#C5A462] font-bold">[ AFILIADO // {affiliate.code.toUpperCase()} ]</span>
          <span>35% POR VENDA · DESCONTO DE R$ 20 AO INDICADO</span>
          <span className="flex-1 h-px bg-[#3B596C]" />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#B6C2CA]">
              Seu link exclusivo de indicação
            </p>
            <p className="font-mono text-sm sm:text-base font-bold text-[#F1EFE7] break-all">
              {affiliate.referralUrl}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              data-track="affiliate_copy_link"
              onClick={() => void handleCopy(affiliate.referralUrl, 'link')}
            >
              {copiedField === 'link' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedField === 'link' ? 'Copiado!' : 'Copiar link'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-track="affiliate_copy_whatsapp"
              className="border-[#C5A462]/60 text-[#F1EFE7] hover:bg-[#0E1B24]"
              onClick={() =>
                void handleCopy(buildWhatsAppReferralText(affiliate.referralUrl), 'wa')
              }
            >
              {copiedField === 'wa' ? <Check className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}
              {copiedField === 'wa' ? 'Texto copiado!' : 'Texto WhatsApp'}
            </Button>
          </div>
        </div>

        {/* Meta 3 vendas = app grátis */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#DCE4E9]">
            <span>Meta: 3 vendas = PMBA90 grátis</span>
            <span>
              {balances.confirmedSalesCount}/{balances.freeAppTarget}{' '}
              {balances.freeAppRemaining === 0 ? '· CONCLUÍDA' : `· faltam ${balances.freeAppRemaining}`}
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#0E1B24] overflow-hidden">
            <div className="h-full bg-[#C5A462] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-ink)]">
            Saldo disponível
          </p>
          <p className="font-display text-2xl font-bold text-[var(--fg)]">
            {formatCentsBRL(balances.availableCents)}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">Mín. saque: R$ 50,00</p>
        </div>
        <div className="border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Em garantia (D+8)
          </p>
          <p className="font-display text-2xl font-bold text-[var(--fg)]">
            {formatCentsBRL(balances.pendingCents)}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">Prazo legal CDC</p>
        </div>
        <div className="border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Em saque / Pago
          </p>
          <p className="font-display text-2xl font-bold text-[var(--fg)]">
            {formatCentsBRL(balances.requestedCents + balances.paidCents)}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            {formatCentsBRL(balances.paidCents)} já recebidos
          </p>
        </div>
        <div className="border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Cliques &amp; Conversão
          </p>
          <p className="font-display text-2xl font-bold text-[var(--fg)]">
            {data.clicksTotal}{' '}
            <span className="font-mono text-xs text-[var(--fg-muted)] font-normal">
              ({Math.round(data.conversionRate * 100)}%)
            </span>
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            {data.clicksLast30d} nos últimos 30d · {balances.confirmedSalesCount} vendas
          </p>
        </div>
      </div>

      {/* Pix & Saque */}
      <section className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-4">
        <div className="tac-hud text-[var(--accent-ink)]">
          <span>[ Chave Pix &amp; Saque ]</span>
          <span className="tac-hud-line" />
        </div>

        <form onSubmit={(e) => void handleSavePix(e)} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1">
            <label htmlFor="pix-type" className="text-xs font-semibold">
              Tipo de chave
            </label>
            <select
              id="pix-type"
              value={pixType}
              onChange={(e) => setPixType(e.target.value as PixKeyType)}
              className="w-full h-9 px-2.5 border border-[var(--border-strong)] bg-[var(--bg)] text-xs focus:border-[var(--accent)] focus:outline-none"
            >
              {PIX_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-5 space-y-1">
            <label htmlFor="pix-key" className="text-xs font-semibold">
              Sua chave Pix
            </label>
            <input
              id="pix-key"
              type="text"
              required
              value={pixKey}
              onChange={(e) => setPixKey(e.target.value)}
              placeholder="Informe a chave para recebimento"
              className="w-full h-9 px-3 border border-[var(--border-strong)] bg-[var(--bg)] font-mono text-xs focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div className="md:col-span-4 flex flex-wrap gap-2">
            <Button type="submit" size="sm" variant="secondary" disabled={busy === 'pix'}>
              {busy === 'pix' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Salvar Pix
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!data.canRequestPayout || busy === 'payout'}
              onClick={() => void handleRequestPayout()}
            >
              {busy === 'payout' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wallet className="h-3.5 w-3.5" />
              )}
              Solicitar saque
            </Button>
          </div>
        </form>

        {feedback && (
          <p className={`text-xs font-medium ${feedback.kind === 'err' ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`}>
            {feedback.msg}
          </p>
        )}
        {data.hasOpenPayout && (
          <p className="text-[11px] text-[var(--fg-muted)]">
            Você já possui um saque em análise. Assim que concluído, novas comissões disponíveis poderão ser sacadas.
          </p>
        )}
      </section>

      <AffiliateSalesTable sales={data.sales} payouts={data.payouts} />
    </div>
  );
}
