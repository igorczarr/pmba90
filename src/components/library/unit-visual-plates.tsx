import { getUnitVisuals } from '@/modules/library/unit-visuals';
import { cn } from '@/lib/utils';

export function UnitVisualPlates({ unitCode }: { unitCode: string }) {
  const visuals = getUnitVisuals(unitCode);
  if (visuals.length === 0) return null;

  return (
    <section className="space-y-4 border-t border-[var(--border)] pt-4">
      <div className="tac-hud text-[var(--accent-ink)]">
        <span>[ {visuals.length} ] DIAGRAMAS &amp; PRANCHAS VISUAIS</span>
        <span className="tac-hud-line" />
      </div>

      <div className="space-y-5">
        {visuals.map((fig) => (
          <figure key={`${unitCode}-${fig.figNum}`} className="tac-figure space-y-2.5">
            <figcaption className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 font-mono text-[10px] tracking-[0.06em] uppercase">
              <span className="bg-[var(--brand)] text-[#C5A462] px-1.5 py-0.5 font-bold tac-chamfer-sm">
                {fig.figNum}
              </span>
              <span className="font-semibold text-[var(--fg)]">{fig.caption}</span>
              <span className="ml-auto text-[var(--fg-muted)] normal-case tracking-normal text-[10px]">
                {fig.source}
              </span>
            </figcaption>

            {fig.kind === 'svg' && fig.svgHtml && (
              <div
                className="w-full overflow-x-auto bg-[var(--surface)] border border-[var(--border)] p-2.5"
                dangerouslySetInnerHTML={{ __html: fig.svgHtml }}
              />
            )}

            {fig.kind === 'map_single' && fig.imagePath && (
              <div className="border border-[var(--border-strong)] bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fig.imagePath}
                  alt={fig.caption}
                  loading="lazy"
                  className="mx-auto block w-full max-h-[420px] object-contain"
                />
              </div>
            )}

            {fig.kind === 'photo' && fig.imagePath && (
              <div className="border border-[var(--border-strong)] bg-[var(--brand)] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fig.imagePath}
                  alt={fig.caption}
                  loading="lazy"
                  className={cn(
                    'block w-full max-h-[340px] object-cover',
                    fig.photoFilter === 'archival' && 'grayscale contrast-110'
                  )}
                />
              </div>
            )}

            {fig.kind === 'map_pair' && fig.imagePath && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                <div className="md:col-span-7 border border-[var(--border-strong)] bg-white p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fig.imagePath}
                    alt={fig.caption}
                    loading="lazy"
                    className="block w-full max-h-[360px] object-contain"
                  />
                </div>
                {fig.notes && fig.notes.length > 0 && (
                  <div className="md:col-span-5 tac-objective-strip space-y-2">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--accent-ink)]">
                      {'//'} Eixos estratégicos (Bahia)
                    </p>
                    <ul className="space-y-1.5 text-xs text-[var(--fg)] leading-relaxed">
                      {fig.notes.map((note, idx) => (
                        <li
                          key={idx}
                          className="border-l-2 border-[var(--border-strong)] pl-2.5"
                        >
                          {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}
