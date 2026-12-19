import { ExternalLink } from 'lucide-react';
import {
  SCOPE_LABELS,
  SOURCE_STATUS_META,
} from '@/components/library/library-labels';
import { SectionSubnav } from '@/components/shell/section-subnav';
import { Badge } from '@/components/ui/badge';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth-guards';
import { getSourcesAndRepertoireData } from '@/modules/library/library-queries';

export const dynamic = 'force-dynamic';

export default async function EstudarFontesPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const db = getDb();
  const { sources, cards, statusCounts } = await getSourcesAndRepertoireData(db);

  return (
    <div className="space-y-8 animate-enter">
      <SectionSubnav
        activeHref="/estudar/fontes"
        items={[
          { href: '/estudar', label: 'Cronograma & Aulas' },
          { href: '/estudar/videos', label: 'Videoaulas' },
          { href: '/estudar/caderno', label: 'Meu Caderno' },
          { href: '/estudar/fontes', label: 'Fontes & Repertório' },
        ]}
      />

      <header className="space-y-1 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
          Rastreabilidade & Propriedade Intelectual
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Fontes Catalogadas & Repertório para Redação
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          {sources.length} fontes registradas (
          <span className="font-mono text-[var(--success)]">
            {statusCounts.acquired ?? 0} baixadas
          </span>{' '}
          ·{' '}
          <span className="font-mono text-[var(--warning)]">
            {statusCounts.manual_required ?? 0} coleta manual
          </span>{' '}
          ·{' '}
          <span className="font-mono text-[var(--danger)]">
            {statusCounts.unavailable ?? 0} indisponíveis
          </span>
          ). Arquivos brutos ficam em <code className="font-mono">/storage/library/</code>{' '}
          (fora do Git).
        </p>
      </header>

      {/* Repertoire cards */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight">
          Fichas de repertório sociocultural e literário ({cards.length})
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {cards.map((card) => (
            <article
              key={card.id}
              className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent)]">
                  {card.author} {card.year ? `(${card.year})` : ''}
                </span>
                <Badge variant="neutral" className="text-[10px]">
                  {card.category === 'literatura'
                    ? 'Literatura'
                    : card.category === 'pesquisa_seguranca'
                      ? 'Segurança Pública'
                      : 'Normativo'}
                </Badge>
              </div>
              <h3 className="text-sm font-semibold text-[var(--fg)]">{card.theme}</h3>
              <p className="text-xs text-[var(--fg)]">
                <strong>Conceito central:</strong> {card.centralConcept}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">
                <strong>Aplicação na redação:</strong> {card.argumentativeApplication}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)]">
                <strong>Limitação da fonte:</strong> {card.sourceLimitations}
              </p>
              <p className="font-mono text-[10px] text-[var(--fg-muted)] border-t border-[var(--border)] pt-2">
                {card.bibliographicReference}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Auditable sources table */}
      <section className="space-y-3 border-t border-[var(--border)] pt-6">
        <h2 className="text-base font-semibold tracking-tight">
          Acervo oficial, legislativo, acadêmico e científico
        </h2>
        <div className="overflow-x-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)] surface-panel">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-elevated)] font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                <th className="p-3">Documento</th>
                <th className="p-3">Escopo</th>
                <th className="p-3">Status</th>
                <th className="p-3">Páginas</th>
                <th className="p-3">Licença</th>
                <th className="p-3">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {sources.map((s) => {
                const st = SOURCE_STATUS_META[s.acquisitionStatus] ?? {
                  label: s.acquisitionStatus,
                  variant: 'neutral' as const,
                };
                return (
                  <tr key={s.id} className="align-top">
                    <td className="p-3 space-y-0.5">
                      <p className="font-medium text-[var(--fg)]">{s.title}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {s.institution} · {s.versionLabel}
                      </p>
                      {s.notes && (
                        <p className="text-[11px] text-[var(--fg-muted)] italic">
                          {s.notes}
                        </p>
                      )}
                    </td>
                    <td className="p-3 whitespace-nowrap text-[var(--fg-muted)]">
                      {SCOPE_LABELS[s.curriculumScope] ?? s.curriculumScope}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <Badge variant={st.variant} className="text-[10px]">
                        {st.label}
                      </Badge>
                    </td>
                    <td className="p-3 whitespace-nowrap font-mono text-[var(--fg-muted)]">
                      {s.pageCount ?? '—'}
                    </td>
                    <td className="p-3 text-[11px] text-[var(--fg-muted)] max-w-[200px]">
                      {s.licenseType}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <a
                        href={s.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                      >
                        Fonte
                        <ExternalLink className="h-3 w-3" />
                      </a>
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
