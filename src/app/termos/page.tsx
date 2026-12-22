import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Termos de Uso e Política de Reembolso — PMBA90',
  description:
    'Condições de licenciamento por 12 meses, garantia legal de 7 dias (CDC), programa de afiliados e diretrizes pedagógicas do PMBA90.',
};

const UPDATED_AT = '22 de dezembro de 2026';

export default function TermosPage() {
  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--fg)] py-10 px-4">
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-4 border-b border-[var(--border)] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-ink)]">
              PMBA90 · Documentação Legal
            </p>
            <Button asChild variant="secondary" size="sm">
              <Link href="/comprar">
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar ao checkout
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Termos de Uso e Política de Reembolso
          </h1>
          <p className="text-xs font-mono text-[var(--fg-muted)]">
            Última atualização: {UPDATED_AT} · Vigência imediata para novas licenças
          </p>
        </header>

        <section className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-[var(--success)]" />
            Resumo executivo
          </div>
          <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
            A licença PMBA90 concede acesso individual por <strong>12 meses (365 dias)</strong> mediante pagamento único — sem renovação automática ou cobrança recorrente. Você tem <strong>7 dias corridos</strong> de arrependimento garantido pelo Código de Defesa do Consumidor (Art. 49).
          </p>
        </section>

        <div className="space-y-7 text-sm leading-relaxed">
          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              1. Objeto e natureza da licença
            </h2>
            <p className="text-[var(--fg-muted)]">
              O PMBA90 é uma plataforma educacional digital de preparação para o concurso de Soldado da Polícia Militar da Bahia (PMBA), composta por biblioteca de estudo, questões oficiais e inéditas, simulados cronometrados, repetição espaçada e diagnóstico de desempenho.
            </p>
            <p className="text-[var(--fg-muted)]">
              A licença é <strong>pessoal, individual e intransferível</strong>, válida por 365 dias corridos a partir da confirmação do pagamento pelo gateway Asaas. O compartilhamento de login, raspagem automatizada ou redistribuição comercial dos conteúdos e apostilas PDF poderá resultar em revogação sem reembolso.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              2. Pagamento e preço
            </h2>
            <p className="text-[var(--fg-muted)]">
              O pagamento é processado exclusivamente em ambiente seguro do <strong>Asaas</strong> (Pix ou Cartão de Crédito). O valor padrão é de <strong>R$ 115,00</strong> em pagamento único, ou <strong>R$ 95,00</strong> quando adquirido através de um link válido de indicação (<code>/r/[codigo]</code>) com desconto bilateral de R$ 20,00.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              3. Direito de arrependimento e reembolso (CDC, Art. 49)
            </h2>
            <p className="text-[var(--fg-muted)]">
              Conforme o Art. 49 do Código de Defesa do Consumidor (Lei nº 8.078/1990), o comprador pode solicitar o cancelamento e reembolso integral em até <strong>7 (sete) dias corridos</strong> contados da confirmação do pagamento, independentemente de justificativa.
            </p>
            <p className="text-[var(--fg-muted)]">
              Após a confirmação do estorno ou contestação (chargeback) junto ao Asaas, o acesso à plataforma é <strong>imediatamente revogado</strong> e eventual comissão pendente de afiliado vinculada àquela venda é estornada.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              4. Programa de indicação (Afiliados)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[var(--fg-muted)]">
              <li>Comissão de <strong>35%</strong> sobre o valor líquido da venda válida (R$ 33,25 por venda de R$ 95,00).</li>
              <li>Prazo de carência de <strong>8 dias (D+8)</strong> após confirmação do pagamento, cobrindo o período legal de reembolso CDC.</li>
              <li>Saque mínimo de <strong>R$ 50,00</strong> via chave Pix cadastrada pelo próprio afiliado, mediante conferência administrativa.</li>
              <li>É estritamente proibida a <strong>auto-indicação</strong>, compra com e-mail próprio ou qualquer prática fraudulenta para manipulação de atribuição.</li>
              <li>O programa não constitui vínculo empregatício nem estrutura de marketing multinível (apenas indicação direta de 1º nível).</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              5. Ausência de vínculo oficial e responsabilidade pedagógica
            </h2>
            <p className="text-[var(--fg-muted)]">
              O PMBA90 é uma iniciativa educacional independente e <strong>não possui vínculo institucional</strong> com a Polícia Militar da Bahia (PMBA), Secretaria da Administração do Estado da Bahia (SAEB), Fundação Carlos Chagas (FCC) ou Instituto Brasileiro de Formação e Capacitação (IBFC).
            </p>
            <p className="text-[var(--fg-muted)]">
              Indicadores internos como Índice de Prontidão, comparativo de nota de corte regional e pontos recuperáveis têm caráter exclusivamente pedagógico e <strong>não representam garantia nem probabilidade estatística de aprovação</strong>.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold border-l-2 border-[var(--accent)] pl-3">
              6. Contato e foro
            </h2>
            <p className="text-[var(--fg-muted)]">
              Solicitações de suporte, ativação de acesso ou exercício do direito de arrependimento devem ser encaminhadas para o canal de atendimento informado no e-mail de confirmação da compra. Aplica-se a legislação brasileira vigente.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--fg-muted)]">
          <span>PMBA90 · Preparação orientada por evidências</span>
          <div className="flex items-center gap-4">
            <Link href="/privacidade" className="underline hover:text-[var(--fg)]">
              Política de Privacidade (LGPD)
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
