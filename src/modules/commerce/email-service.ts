import { getResendConfig } from './commerce-config';
import { formatCentsBRL } from './pricing';

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailSendResult> {
  const cfg = getResendConfig();
  if (!cfg.configured || !cfg.apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY não configurada.' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: cfg.fromEmail,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      return { sent: false, reason: `Resend HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Falha ao enviar e-mail.',
    };
  }
}

function wrapEmailFrame(kicker: string, title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#F1EFE7;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#182D3B;">
  <div style="max-width:560px;margin:0 auto;background:#FAF9F5;border:1px solid #D8C9AB;">
    <div style="background:#182D3B;padding:20px 24px;border-bottom:3px solid #C5A462;">
      <p style="margin:0 0 6px;font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#C5A462;">${escapeHtml(kicker)}</p>
      <h1 style="margin:0;font-size:22px;color:#F1EFE7;letter-spacing:0.01em;">${escapeHtml(title)}</h1>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6;color:#182D3B;">
      ${bodyHtml}
    </div>
    <div style="padding:14px 24px;border-top:1px solid #D8C9AB;background:#F1EFE7;font-size:11px;color:#4B5B66;">
      PMBA90 — Sistema de Preparação para Soldado PMBA.
    </div>
  </div>
</body>
</html>`;
}

export async function sendPurchaseWelcomeEmail(input: {
  toEmail: string;
  buyerName: string;
  amountCents: number;
  expiresAt: Date;
  loginUrl: string;
  claimUrl: string;
}): Promise<EmailSendResult> {
  const firstName = input.buyerName.trim().split(/\s+/)[0] || 'Candidato';
  const expiresLabel = input.expiresAt.toLocaleDateString('pt-BR');
  const html = wrapEmailFrame(
    'PMBA90 // ACESSO LIBERADO',
    'Sua licença de 12 meses está ativa',
    `<p style="margin:0 0 12px;">Olá, <strong>${escapeHtml(firstName)}</strong>.</p>
     <p style="margin:0 0 12px;">Confirmamos seu pagamento de <strong>${escapeHtml(formatCentsBRL(input.amountCents))}</strong>. Seu acesso ao PMBA90 está válido até <strong>${escapeHtml(expiresLabel)}</strong>.</p>
     <p style="margin:0 0 16px;padding:12px;background:#F1EFE7;border-left:3px solid #A88A52;">
       <strong>Como entrar:</strong> clique abaixo e faça login com o Google usando o e-mail <strong>${escapeHtml(input.toEmail)}</strong>.
     </p>
     <p style="margin:0 0 20px;">
       <a href="${escapeHtml(input.loginUrl)}" style="display:inline-block;background:#182D3B;color:#C5A462;text-decoration:none;font-weight:700;padding:12px 20px;font-size:13px;letter-spacing:0.05em;text-transform:uppercase;">Entrar no PMBA90</a>
     </p>
     <p style="margin:0 0 8px;font-size:12px;color:#4B5B66;">Comprou com um e-mail diferente do seu Gmail de login? Use este link exclusivo para vincular o acesso à sua conta:</p>
     <p style="margin:0;font-size:12px;word-break:break-all;"><a href="${escapeHtml(input.claimUrl)}" style="color:#7A5E1A;">${escapeHtml(input.claimUrl)}</a></p>`
  );

  return sendResendEmail({
    to: input.toEmail,
    subject: 'PMBA90 — Acesso liberado! Entre agora na plataforma',
    html,
  });
}

export async function sendAffiliateSaleEmail(input: {
  toEmail: string;
  affiliateName: string;
  commissionCents: number;
  maturesAt: Date;
  dashboardUrl: string;
}): Promise<EmailSendResult> {
  const firstName = input.affiliateName.trim().split(/\s+/)[0] || 'Parceiro';
  const maturesLabel = input.maturesAt.toLocaleDateString('pt-BR');
  const html = wrapEmailFrame(
    'PMBA90 // NOVA VENDA INDICADA',
    `Você ganhou ${formatCentsBRL(input.commissionCents)}`,
    `<p style="margin:0 0 12px;">Boa, <strong>${escapeHtml(firstName)}</strong>.</p>
     <p style="margin:0 0 12px;">Uma nova compra foi confirmada pelo seu link de indicação. Sua comissão de <strong>${escapeHtml(formatCentsBRL(input.commissionCents))}</strong> está em período de garantia legal (CDC) e fica disponível em <strong>${escapeHtml(maturesLabel)}</strong>.</p>
     <p style="margin:20px 0 0;">
       <a href="${escapeHtml(input.dashboardUrl)}" style="display:inline-block;background:#182D3B;color:#C5A462;text-decoration:none;font-weight:700;padding:12px 20px;font-size:13px;letter-spacing:0.05em;text-transform:uppercase;">Ver saldo e vendas</a>
     </p>`
  );

  return sendResendEmail({
    to: input.toEmail,
    subject: `PMBA90 — Nova comissão registrada (${formatCentsBRL(input.commissionCents)})`,
    html,
  });
}
