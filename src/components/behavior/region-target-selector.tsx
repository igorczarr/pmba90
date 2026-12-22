'use client';

import { useState } from 'react';
import { Check, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import type { RegionOptionDTO } from '@/modules/behavior/regional-queries';
import type {
  CandidateGender,
  CompetitionModality,
} from '@/modules/behavior/regional-readiness';
import { cn } from '@/lib/utils';

interface RegionTargetSelectorProps {
  regions: RegionOptionDTO[];
  initialRegionCode: string | null;
  initialGender: CandidateGender | null;
  initialModality: CompetitionModality | null;
  variant?: 'banner' | 'compact' | 'settings';
  onSaved?: (next: {
    targetRegionCode: string;
    targetGender: CandidateGender;
    targetModality: CompetitionModality;
  }) => void;
}

export function RegionTargetSelector({
  regions,
  initialRegionCode,
  initialGender,
  initialModality,
  variant = 'compact',
  onSaved,
}: RegionTargetSelectorProps) {
  const router = useRouter();
  const [regionCode, setRegionCode] = useState(
    initialRegionCode ?? regions[0]?.code ?? 'REG-01'
  );
  const [gender, setGender] = useState<CandidateGender>(
    initialGender ?? 'masculino'
  );
  const [modality, setModality] = useState<CompetitionModality>(
    initialModality ?? 'ampla'
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedRegion = regions.find((r) => r.code === regionCode) ?? regions[0];
  const previewCutoff = selectedRegion?.cutoffs.find(
    (c) => c.gender === gender && c.modality === modality
  );

  const isDirty =
    regionCode !== initialRegionCode ||
    gender !== initialGender ||
    modality !== initialModality;

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const res = await fetch('/api/v1/behavior/target-region', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRegionCode: regionCode,
          targetGender: gender,
          targetModality: modality,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(data.error?.message ?? 'Não foi possível salvar sua região.');
        return;
      }
      setSavedMsg('Região salva e meta atualizada.');
      onSaved?.({
        targetRegionCode: regionCode,
        targetGender: gender,
        targetModality: modality,
      });
      router.refresh();
    } catch (err) {
      console.debug('[region-selector] save failed', err);
      setError('Erro de conexão ao salvar região alvo.');
    } finally {
      setSaving(false);
    }
  }

  if (regions.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        'border border-[var(--border)] bg-[var(--surface)]',
        variant === 'banner' ? 'p-4 sm:p-5 border-l-4 border-l-[var(--accent)]' : 'p-4'
      )}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent-ink)]">
              <MapPin className="h-3.5 w-3.5" />
              {variant === 'banner'
                ? 'Configure sua região PMBA'
                : 'Região de classificação & modalidade'}
            </p>
            {variant !== 'compact' && (
              <p className="text-xs text-[var(--fg-muted)]">
                A nota de corte e o plano de pontos passam a seguir seu polo, sexo e concorrência.
              </p>
            )}
          </div>
          {previewCutoff && (
            <div className="text-right font-mono text-[11px] tabular-nums">
              <span className="text-[var(--fg-muted)]">Corte obj.: </span>
              <strong className="text-[var(--fg)]">
                {previewCutoff.objectiveCutoffScore.toFixed(2)} pts
              </strong>
              <span className="text-[var(--fg-muted)]"> · Meta: </span>
              <strong className="text-[var(--accent-ink)]">
                {previewCutoff.tacticalTargetScore.toFixed(2)}
              </strong>
              {previewCutoff.vacancies !== null && (
                <span className="block text-[10px] text-[var(--fg-muted)]">
                  {previewCutoff.vacancies} vagas (SAEB 05/2022)
                  {previewCutoff.finalCombinedCutoff !== null
                    ? ` · Final ${previewCutoff.finalCombinedCutoff.toFixed(2)}/200`
                    : ''}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <label className="sm:col-span-5 space-y-1 text-xs">
            <span className="text-[var(--fg-muted)] font-medium">Polo / Região</span>
            <select
              value={regionCode}
              onChange={(e) => {
                setRegionCode(e.target.value);
                setSavedMsg(null);
              }}
              className="w-full h-9 px-2.5 border border-[var(--border-strong)] bg-[var(--bg)] text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
            >
              {regions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code} · {r.name}
                </option>
              ))}
            </select>
          </label>

          <label className="sm:col-span-3 space-y-1 text-xs">
            <span className="text-[var(--fg-muted)] font-medium">Sexo</span>
            <select
              value={gender}
              onChange={(e) => {
                setGender(e.target.value as CandidateGender);
                setSavedMsg(null);
              }}
              className="w-full h-9 px-2.5 border border-[var(--border-strong)] bg-[var(--bg)] text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
            </select>
          </label>

          <label className="sm:col-span-2 space-y-1 text-xs">
            <span className="text-[var(--fg-muted)] font-medium">Modalidade</span>
            <select
              value={modality}
              onChange={(e) => {
                setModality(e.target.value as CompetitionModality);
                setSavedMsg(null);
              }}
              className="w-full h-9 px-2.5 border border-[var(--border-strong)] bg-[var(--bg)] text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="ampla">Ampla</option>
              <option value="negros">Negros (30%)</option>
            </select>
          </label>

          <div className="sm:col-span-2">
            <Button
              type="button"
              size="sm"
              className="w-full h-9"
              disabled={saving || (!isDirty && Boolean(initialRegionCode))}
              onClick={() => void handleSave()}
            >
              {saving ? 'Salvando...' : 'Aplicar'}
            </Button>
          </div>
        </div>

        {(error || savedMsg) && (
          <p
            className={cn(
              'text-xs flex items-center gap-1.5',
              error ? 'text-[var(--danger)]' : 'text-[var(--success)]'
            )}
          >
            {!error && <Check className="h-3.5 w-3.5" />}
            {error ?? savedMsg}
          </p>
        )}
      </div>
    </div>
  );
}
