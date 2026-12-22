import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Política de Privacidade (LGPD) — PMBA90',
  description:
    'Como o PMBA90 coleta, protege, armazena e trata seus dados pessoais conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).',
};

const UPDATED_AT = '22 de dezembro de 2026';

export default function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--fg)] py-10 px-4">
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-4 border-b border-[var(--border)] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-ink)]">
              PMBA90 · Conformidade LGPD
            </p>
            <Button asChild variant="secondary" size="sm">
              <Link href="/comprar">
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar ao checkout
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Política de Privacidade
          </h1>
          <p className="text-xs font-mono text-[var(--fg-muted)]">
            Última atualização: {UPDATED_AT} · Lei nº 13.709/2018 (LGPD)
          </p>
        </header>

        <section className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Lock className="h-4 w-4 text-[var(--success)]" />
            Princípio de minimização de dados
          </div>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            O PMBA90 <strong>não armazena CPF em texto puro</strong> em seu banco de dados. O CPF informado no checkout é encaminhado diretamente ao processador de pagamentos Asaas e convertido localmente apenas em hash criptográfico SHA-256 com salt para integridade e prevenção de fraude.
          </p>
        </section>

        <div className="space-y-7 text-sm leading-relaxed">
          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              1. Dados pessoais coletados
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--fg-muted)]">
              <li><strong>Conta e acesso:</strong> nome, e-mail e foto de perfil (quando fornecida pelo provedor de login Clerk/Google).</li>
              <li><strong>Checkout e licença:</strong> nome, e-mail, hash salgado do CPF, método de pagamento, status da cobrança e identificador de pedido.</li>
              <li><strong>Desempenho pedagógico:</strong> respostas a questões, diagnósticos de erro, revisões espaçadas, simulados, anotações pessoais e escolha opcional de região/sexo/modalidade alvo da PMBA.</li>
              <li><strong>Programa de afiliados:</strong> código de indicação, chave Pix fornecida voluntariamente para repasses e hashes anonimizados de IP/User-Agent para prevenção de cliques fraudulentos.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              2. Finalidade e base legal
            </h2>
            <p className="text-[var(--fg-muted)]">
              Tratamos seus dados com base na <strong>execução de contrato</strong> (entrega da plataforma, liberação de licença e pagamento de comissões), no <strong>cumprimento de obrigação legal/regulatória</strong> (faturamento, CDC e prevenção à fraude) e no <strong>legítimo interesse</strong> (segurança, estatísticas agregadas e melhoria do produto). Estatísticas de turma por região são sempre exibidas de forma <strong>agregada e anônima</strong> (mínimo de 15 candidatos ativos).
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              3. Operadores e compartilhamento
            </h2>
            <p className="text-[var(--fg-muted)]">
              Não vendemos dados pessoais. Compartilhamos apenas o estritamente necessário com os operadores abaixo:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--fg-muted)]">
              <li><strong>Clerk:</strong> autenticação segura e gerenciamento de sessões.</li>
              <li><strong>Neon PostgreSQL e Vercel:</strong> banco de dados gerenciado e hospedagem da aplicação.</li>
              <li><strong>Asaas:</strong> processamento de pagamentos Pix/Cartão e repasses Pix de afiliados.</li>
              <li><strong>Resend:</strong> envio de e-mails transacionais de ativação e notificação de vendas.</li>
              <li><strong>Google Tag Manager, Meta Pixel/Conversions API e Microsoft Clarity:</strong> mensuração de conversão e diagnóstico de usabilidade (com hash SHA-256 de e-mail na API de Conversões da Meta).</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              4. Cookies utilizados
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--fg-muted)]">
              <li><strong>Sessão Clerk:</strong> estritamente necessário para manter o usuário autenticado.</li>
              <li><strong><code>pmba90_ref</code> (30 dias, <code>httpOnly</code>):</strong> registra o código do afiliado que indicou o desconto de R$ 20,00.</li>
              <li><strong><code>_fbp</code> e <code>_fbc</code> (quando presentes):</strong> identificadores de atribuição de campanha para deduplicação de eventos de compra no Meta Ads.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              5. Retenção e direitos do titular (Art. 18 LGPD)
            </h2>
            <p className="text-[var(--fg-muted)]">
              Você pode solicitar confirmação de tratamento, acesso, correção de dados incompletos, portabilidade ou exclusão da conta (ressalvadas obrigações legais de guarda fiscal e registros de pagamento) por meio do canal de atendimento informado no e-mail transacional da compra.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--fg-muted)]">
          <span>PMBA90 · Preparação orientada por evidências</span>
          <div className="flex items-center gap-4">
            <Link href="/termos" className="underline hover:text-[var(--fg)]">
              Termos de Uso & Reembolso
            </Link>
            <Link href="/comprar" className="underline hover:text-[var(--fg)]">
              Ir para o Checkout
            </Link>
          </div>
        </footer>
      </article>
    </main>
  );
}
