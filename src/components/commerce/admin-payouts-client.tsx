'use client';

import { useState } from 'react';
import { Check, CheckCircle2, Copy, Loader2, Send, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { AdminCommerceOverviewDTO } from '@/modules/commerce/admin-commerce-service';
import { formatCentsBRL } from '@/modules/commerce/pricing';

const PAYOUT_BADGE: Record<string, { label: string; variant: 'warning' | 'accent' | 'success' | 'danger' }> = {
  requested: { label: 'Solicitado', variant: 'warning' },
  processing: { label: 'Processando', variant: 'accent' },
  paid: { label: 'Pago', variant: 'success' },
  rejected: { label: 'Recusado', variant: 'danger' },
};

const ORDER_BADGE: Record<string, { label: string; variant: 'warning' | 'success' | 'danger' | 'neutral' }> = {
  pending: { label: 'Pendente', variant: 'warning' },
  paid: { label: 'Pago', variant: 'success' },
  refunded: { label: 'Estornado', variant: 'danger' },
  chargeback: { label: 'Chargeback', variant: 'danger' },
  canceled: { label: 'Cancelado', variant: 'neutral' },
};

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function AdminPayoutsClient({
  initialData,
}: {
  initialData: AdminCommerceOverviewDTO;
}) {
  const [data, setData] = useState(initialData);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);

  async function refresh() {
    const res = await fetch('/api/v1/admin/payouts', {
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    });
    if (res.ok) {
      setData((await res.json()) as AdminCommerceOverviewDTO);
    }
  }

  async function handleAction(
    payoutId: string,
    action: 'approve_pay' | 'mark_paid' | 'reject'
  ) {
    setBusyId(payoutId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/admin/payouts/${encodeURIComponent(payoutId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
        signal: AbortSignal.timeout(15_000),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback({ kind: 'err', msg: json.error?.message ?? 'Falha na operação.' });
        return;
      }
      await refresh();
      setFeedback({
        kind: 'ok',
        msg:
          action === 'reject'
            ? 'Saque recusado e saldo devolvido ao afiliado.'
            : 'Saque baixado como pago.',
      });
    } catch {
      setFeedback({ kind: 'err', msg: 'Tempo esgotado ao atualizar saque.' });
    } finally {
      setBusyId(null);
    }
  }

  async function copyKey(id: string, key: string) {
    await navigator.clipboard.writeText(key);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1_800);
  }

  const { kpis } = data;

  return (
    <div className="space-y-6 animate-enter">
      <header className="tac-discipline-banner p-5 sm:p-6 space-y-2">
        <div className="tac-hud text-[#B6C2CA]">
          <span className="text-[#C5A462] font-bold">[ COMANDO // FINANCEIRO ]</span>
          <span>ASAAS V3 · VENDAS &amp; SAQUES PIX</span>
          <span className="flex-1 h-px bg-[#3B596C]" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#F1EFE7]">
          Painel de vendas e saques de afiliados
        </h1>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-ink)]">
            Receita bruta (pagos)
          </p>
          <p className="font-display text-2xl font-bold">{formatCentsBRL(kpis.grossRevenueCents)}</p>
          <p className="text-[11px] text-[var(--fg-muted)]">{kpis.paidOrdersCount} vendas pagas</p>
        </div>
        <div className="border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Receita líquida
          </p>
          <p className="font-display text-2xl font-bold">{formatCentsBRL(kpis.netRevenueCents)}</p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            {kpis.pendingOrdersCount} pend. · {kpis.refundedOrdersCount} estorn.
          </p>
        </div>
        <div className="border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Saques solicitados
          </p>
          <p className="font-display text-2xl font-bold">
            {formatCentsBRL(kpis.commissionsRequestedCents)}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Disp. p/ saque: {formatCentsBRL(kpis.commissionsAvailableCents)}
          </p>
        </div>
        <div className="border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Comissões pagas
          </p>
          <p className="font-display text-2xl font-bold">
            {formatCentsBRL(kpis.commissionsPaidCents)}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Garantia D+8: {formatCentsBRL(kpis.commissionsPendingCents)}
          </p>
        </div>
      </div>

      {feedback && (
        <p className={`text-xs font-medium border-l-2 pl-2.5 ${feedback.kind === 'err' ? 'border-[var(--danger)] text-[var(--danger)]' : 'border-[var(--success)] text-[var(--success)]'}`}>
          {feedback.msg}
        </p>
      )}

      {/* Fila de saques */}
      <section className="space-y-3">
        <div className="tac-hud text-[var(--accent-ink)]">
          <span>[ Fila de saques Pix · {data.payouts.length} ]</span>
          <span className="tac-hud-line" />
        </div>
        <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)]">
          <table className="tac-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Afiliado</th>
                <th>Valor</th>
                <th>Chave Pix</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {data.payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-xs text-[var(--fg-muted)] py-6">
                    Nenhum saque solicitado ainda.
                  </td>
                </tr>
              ) : (
                data.payouts.map((p) => {
                  const badge = PAYOUT_BADGE[p.status] ?? { label: p.status, variant: 'neutral' as const };
                  const canAct = p.status === 'requested' || p.status === 'processing';
                  return (
                    <tr key={p.id}>
                      <td className="font-mono">{fmtDate(p.requestedAt)}</td>
                      <td>
                        <p className="font-semibold">{p.affiliateName}</p>
                        <p className="text-[11px] text-[var(--fg-muted)] font-mono">{p.affiliateCode}</p>
                      </td>
                      <td className="font-mono font-semibold">{formatCentsBRL(p.amountCents)}</td>
                      <td>
                        <div className="flex items-center gap-1.5 font-mono text-[11px]">
                          <span>{p.pixKeyType.toUpperCase()}: {p.pixKey}</span>
                          <button
                            type="button"
                            onClick={() => void copyKey(p.id, p.pixKey)}
                            className="text-[var(--accent-ink)] cursor-pointer"
                            aria-label="Copiar chave Pix"
                          >
                            {copiedId === p.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td>
                        <Badge variant={badge.variant} className="text-[10px]">
                          {badge.label}
                        </Badge>
                      </td>
                      <td>
                        {canAct ? (
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              size="sm"
                              disabled={busyId === p.id}
                              onClick={() => void handleAction(p.id, 'approve_pay')}
                            >
                              {busyId === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                              Pagar Asaas
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busyId === p.id}
                              onClick={() => void handleAction(p.id, 'mark_paid')}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Baixa manual
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === p.id}
                              onClick={() => void handleAction(p.id, 'reject')}
                            >
                              <XCircle className="h-3 w-3" />
                              Recusar
                            </Button>
                          </div>
                        ) : (
                          <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                            {p.asaasTransferId ?? fmtDate(p.paidAt)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Últimos pedidos */}
      <section className="space-y-3">
        <div className="tac-hud text-[var(--accent-ink)]">
          <span>[ Últimos pedidos · {data.recentOrders.length} ]</span>
          <span className="tac-hud-line" />
        </div>
        <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)]">
          <table className="tac-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Comprador</th>
                <th>Valor</th>
                <th>Método</th>
                <th>Indicação</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.map((o) => {
                const badge = ORDER_BADGE[o.status] ?? { label: o.status, variant: 'neutral' as const };
                return (
                  <tr key={o.id}>
                    <td className="font-mono">{fmtDate(o.paidAt ?? o.createdAt)}</td>
                    <td>
                      <p className="font-medium">{o.buyerName}</p>
                      <p className="text-[11px] text-[var(--fg-muted)] font-mono">{o.buyerEmail}</p>
                    </td>
                    <td className="font-mono">{formatCentsBRL(o.amountCents)}</td>
                    <td className="font-mono text-[var(--fg-muted)]">{o.billingType}</td>
                    <td className="font-mono text-[var(--accent-ink)]">{o.referralCode ?? '—'}</td>
                    <td>
                      <Badge variant={badge.variant} className="text-[10px]">
                        {badge.label}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
