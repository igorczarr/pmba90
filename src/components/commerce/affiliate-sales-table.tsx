import { Badge } from '@/components/ui/badge';
import type {
  AffiliatePayoutRowDTO,
  AffiliateSaleRowDTO,
} from '@/modules/commerce/affiliate-service';
import { formatCentsBRL } from '@/modules/commerce/pricing';

const SALE_STATUS_META: Record<
  AffiliateSaleRowDTO['status'],
  { label: string; variant: 'warning' | 'success' | 'neutral' | 'danger' }
> = {
  pending: { label: 'Garantia D+8', variant: 'warning' },
  available: { label: 'Disponível', variant: 'success' },
  paid: { label: 'Pago', variant: 'neutral' },
  reversed: { label: 'Estornado', variant: 'danger' },
};

const PAYOUT_STATUS_META: Record<
  AffiliatePayoutRowDTO['status'],
  { label: string; variant: 'warning' | 'accent' | 'success' | 'danger' }
> = {
  requested: { label: 'Solicitado', variant: 'warning' },
  processing: { label: 'Processando', variant: 'accent' },
  paid: { label: 'Pago', variant: 'success' },
  rejected: { label: 'Recusado', variant: 'danger' },
};

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function AffiliateSalesTable({
  sales,
  payouts,
}: {
  sales: AffiliateSaleRowDTO[];
  payouts: AffiliatePayoutRowDTO[];
}) {
  return (
    <div className="space-y-6">
      {/* Vendas indicadas */}
      <section className="space-y-3">
        <div className="tac-hud text-[var(--accent-ink)]">
          <span>[ Vendas indicadas · {sales.length} ]</span>
          <span className="tac-hud-line" />
        </div>

        {sales.length === 0 ? (
          <div className="border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-xs text-[var(--fg-muted)]">
            Nenhuma venda registrada ainda. Compartilhe seu link em grupos de estudo PMBA — seu indicado ganha R$ 20 de desconto e você recebe 35% (R$ 33,25).
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)] surface-panel">
            <table className="tac-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Aluno</th>
                  <th>Pagamento</th>
                  <th>Venda</th>
                  <th>Sua comissão</th>
                  <th>Liberação</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => {
                  const meta = SALE_STATUS_META[s.status];
                  const label =
                    s.status === 'available' && s.payoutId
                      ? 'Em saque'
                      : meta.label;
                  return (
                    <tr key={s.id}>
                      <td className="font-mono">{fmtDate(s.paidAt)}</td>
                      <td className="font-medium">{s.buyerMasked}</td>
                      <td className="font-mono text-[var(--fg-muted)]">
                        {s.billingType === 'PIX' ? 'Pix' : 'Cartão'}
                      </td>
                      <td className="font-mono">{formatCentsBRL(s.amountCents)}</td>
                      <td className="font-mono font-semibold text-[var(--accent-ink)]">
                        {formatCentsBRL(s.commissionCents)}
                      </td>
                      <td className="font-mono text-[var(--fg-muted)]">
                        {fmtDate(s.maturesAt)}
                      </td>
                      <td>
                        <Badge variant={meta.variant} className="text-[10px]">
                          {label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Histórico de saques */}
      <section className="space-y-3">
        <div className="tac-hud text-[var(--accent-ink)]">
          <span>[ Histórico de saques Pix · {payouts.length} ]</span>
          <span className="tac-hud-line" />
        </div>

        {payouts.length === 0 ? (
          <div className="border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-xs text-[var(--fg-muted)]">
            Nenhum saque solicitado até o momento.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)] surface-panel">
            <table className="tac-table">
              <thead>
                <tr>
                  <th>Solicitado em</th>
                  <th>Valor</th>
                  <th>Chave Pix</th>
                  <th>Status</th>
                  <th>Pago em</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => {
                  const meta = PAYOUT_STATUS_META[p.status];
                  return (
                    <tr key={p.id}>
                      <td className="font-mono">{fmtDate(p.requestedAt)}</td>
                      <td className="font-mono font-semibold">
                        {formatCentsBRL(p.amountCents)}
                      </td>
                      <td className="font-mono text-[var(--fg-muted)]">
                        {p.pixKeyType.toUpperCase()} · {p.pixKeyMasked}
                      </td>
                      <td>
                        <Badge variant={meta.variant} className="text-[10px]">
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="font-mono text-[var(--fg-muted)]">
                        {fmtDate(p.paidAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
