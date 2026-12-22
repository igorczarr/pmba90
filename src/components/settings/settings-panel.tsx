'use client';

import {
  Camera,
  CheckCircle2,
  Database,
  LogOut,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RegionTargetSelector } from '@/components/behavior/region-target-selector';
import type { RegionOptionDTO } from '@/modules/behavior/regional-queries';
import type {
  CandidateGender,
  CompetitionModality,
} from '@/modules/behavior/regional-readiness';
import { useClerk } from '@clerk/nextjs';
import { cn } from '@/lib/utils';
import {
  PROFILE_PRESETS,
  STUDY_PROFILE_TIERS,
  WEEKDAY_LABELS,
  type StudyProfileTier,
} from '@/modules/behavior/profile-schema';

interface SettingsUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
}

interface StudyProfileState {
  profileTier: StudyProfileTier;
  dailyMinutesTarget: number;
  dailyQuestionsTarget: number;
  weeklyDaysTarget: number;
  scheduledRestWeekday: number | null;
  targetRegionCode: string | null;
  targetGender: CandidateGender | null;
  targetModality: CompetitionModality | null;
  implementationIntentions: Array<{
    id: string;
    trigger: string;
    action: string;
    durationMinutes: number;
  }>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PM';
  if (parts.length === 1) return (parts[0] ?? 'PM').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Falha ao processar imagem.'));
          return;
        }
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const dx = (size - w) / 2;
        const dy = (size - h) / 2;
        ctx.drawImage(img, dx, dy, w, h);
        const webp = canvas.toDataURL('image/webp', 0.85);
        resolve(
          webp.startsWith('data:image/webp;base64,')
            ? webp
            : canvas.toDataURL('image/jpeg', 0.85)
        );
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsPanel({
  user,
  initialStudyProfile,
  availableRegions = [],
}: {
  user: SettingsUser;
  initialStudyProfile: StudyProfileState;
  availableRegions?: RegionOptionDTO[];
}) {
  const router = useRouter();
  const { signOut } = useClerk();
  const { setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user.name);
  const [image, setImage] = useState<string | null>(user.image);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountMsg, setAccountMsg] = useState<string | null>(null);
  const [accountErr, setAccountErr] = useState<string | null>(null);

  const [study, setStudy] = useState<StudyProfileState>(initialStudyProfile);
  const [savingStudy, setSavingStudy] = useState(false);
  const [studyMsg, setStudyMsg] = useState<string | null>(null);
  const [studyErr, setStudyErr] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setAccountErr('Use uma imagem PNG, JPEG ou WebP.');
      return;
    }

    setAccountErr(null);
    setAccountMsg(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setImage(dataUrl);
    } catch (err) {
      setAccountErr(err instanceof Error ? err.message : 'Erro ao processar foto.');
    }
  }

  async function handleSaveAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingAccount(true);
    setAccountMsg(null);
    setAccountErr(null);
    try {
      const res = await fetch('/api/v1/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), image }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAccountErr(data?.error?.message ?? 'Não foi possível salvar o perfil.');
        return;
      }
      setName(data.user.name);
      setImage(data.user.image ?? null);
      setAccountMsg('Perfil atualizado.');
      router.refresh();
    } catch {
      setAccountErr('Erro de conexão ao salvar perfil.');
    } finally {
      setSavingAccount(false);
    }
  }

  function applyPreset(tier: StudyProfileTier) {
    const p = PROFILE_PRESETS[tier];
    setStudy((prev) => ({
      ...prev,
      profileTier: p.tier,
      dailyMinutesTarget: p.dailyMinutesTarget,
      dailyQuestionsTarget: p.dailyQuestionsTarget,
      weeklyDaysTarget: p.weeklyDaysTarget,
    }));
    setStudyMsg(null);
  }

  async function handleSaveStudy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingStudy(true);
    setStudyMsg(null);
    setStudyErr(null);
    try {
      const res = await fetch('/api/v1/behavior/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(study),
      });
      if (!res.ok) {
        const data = await res.json();
        setStudyErr(data?.error?.message ?? 'Não foi possível salvar as metas.');
        return;
      }
      setStudyMsg('Metas salvas.');
      router.refresh();
    } catch {
      setStudyErr('Erro de conexão ao salvar metas.');
    } finally {
      setSavingStudy(false);
    }
  }

  async function handleSignOut() {
    await signOut({ redirectUrl: '/login' });
  }

  const isStaff = user.role === 'admin' || user.role === 'reviewer';

  return (
    <div className="space-y-6 animate-enter">
      <header className="space-y-1 border-b border-[var(--border)] pb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
          Conta e preferências
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Perfil, foto, metas diárias e preferências de exibição.
        </p>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left column (7/12): Profile + Study Goals */}
        <div className="xl:col-span-7 space-y-6">
          <form
            onSubmit={handleSaveAccount}
            className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-6 space-y-5"
          >
            <div className="space-y-0.5 border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-semibold tracking-tight">
                Perfil e foto
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Essas informações aparecem no cabeçalho e no resumo diário.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="h-16 w-16 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] overflow-hidden flex items-center justify-center shrink-0">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt={name || user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-mono text-base font-semibold text-[var(--fg)]">
                    {getInitials(name || user.name)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Alterar foto
                </Button>
                {image && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-[var(--danger)]"
                    onClick={() => setImage(null)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </Button>
                )}
                <span className="w-full text-[11px] text-[var(--fg-muted)]">
                  PNG, JPEG ou WebP · ajustada automaticamente para 256×256.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-name"
                  className="text-xs font-medium text-[var(--fg)]"
                >
                  Nome de exibição
                </label>
                <Input
                  id="profile-name"
                  value={name}
                  minLength={2}
                  maxLength={80}
                  onChange={(e) => {
                    setName(e.target.value);
                    setAccountMsg(null);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-email"
                  className="text-xs font-medium text-[var(--fg-muted)]"
                >
                  E-mail
                </label>
                <Input id="profile-email" value={user.email} disabled />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <div className="text-xs">
                {accountErr && (
                  <span className="text-[var(--danger)]">{accountErr}</span>
                )}
                {accountMsg && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[var(--success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {accountMsg}
                  </span>
                )}
              </div>
              <Button type="submit" disabled={savingAccount}>
                {savingAccount ? 'Salvando...' : 'Salvar perfil'}
              </Button>
            </div>
          </form>

          <form
            onSubmit={handleSaveStudy}
            className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-6 space-y-5"
          >
            <div className="space-y-0.5 border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-semibold tracking-tight">
                Metas de estudo
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Ajuste o volume diário e o dia de descanso usado no cálculo da sequência.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STUDY_PROFILE_TIERS.map((tier) => {
                const preset = PROFILE_PRESETS[tier];
                const active = study.profileTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => applyPreset(tier)}
                    className={cn(
                      'rounded-[2px] border px-3 py-2 text-left transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--fg)]'
                        : 'border-[var(--border)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]'
                    )}
                  >
                    <span className="block text-xs font-semibold">
                      {preset.label}
                    </span>
                    <span className="font-mono text-[10px]">
                      {preset.dailyMinutesTarget}m · {preset.dailyQuestionsTarget}q
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="goal-min" className="text-xs font-medium">
                  Minutos por dia
                </label>
                <Input
                  id="goal-min"
                  type="number"
                  min={5}
                  max={240}
                  value={study.dailyMinutesTarget}
                  onChange={(e) =>
                    setStudy((prev) => ({
                      ...prev,
                      dailyMinutesTarget: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="goal-q" className="text-xs font-medium">
                  Questões por dia
                </label>
                <Input
                  id="goal-q"
                  type="number"
                  min={3}
                  max={120}
                  value={study.dailyQuestionsTarget}
                  onChange={(e) =>
                    setStudy((prev) => ({
                      ...prev,
                      dailyQuestionsTarget: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="goal-days" className="text-xs font-medium">
                  Dias por semana
                </label>
                <Input
                  id="goal-days"
                  type="number"
                  min={1}
                  max={7}
                  value={study.weeklyDaysTarget}
                  onChange={(e) =>
                    setStudy((prev) => ({
                      ...prev,
                      weeklyDaysTarget: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5 max-w-xs">
              <label htmlFor="rest-day" className="text-xs font-medium">
                Dia de descanso programado
              </label>
              <select
                id="rest-day"
                value={study.scheduledRestWeekday ?? ''}
                onChange={(e) =>
                  setStudy((prev) => ({
                    ...prev,
                    scheduledRestWeekday:
                      e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="h-9 w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm"
              >
                <option value="">Sem descanso fixo</option>
                {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                  <option key={d} value={d}>
                    {WEEKDAY_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <div className="text-xs">
                {studyErr && (
                  <span className="text-[var(--danger)]">{studyErr}</span>
                )}
                {studyMsg && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[var(--success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {studyMsg}
                  </span>
                )}
              </div>
              <Button type="submit" disabled={savingStudy}>
                {savingStudy ? 'Salvando...' : 'Salvar metas'}
              </Button>
            </div>
          </form>
        </div>

        {/* Right column (5/12): Region + Appearance + Account */}
        <div className="xl:col-span-5 space-y-6">
          {availableRegions.length > 0 && (
            <RegionTargetSelector
              regions={availableRegions}
              initialRegionCode={study.targetRegionCode}
              initialGender={study.targetGender}
              initialModality={study.targetModality}
              variant="settings"
              onSaved={(next) =>
                setStudy((prev) => ({
                  ...prev,
                  targetRegionCode: next.targetRegionCode,
                  targetGender: next.targetGender,
                  targetModality: next.targetModality,
                }))
              }
            />
          )}

          <section className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-4">
            <div className="space-y-0.5 border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-semibold tracking-tight">
                Aparência
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Escolha o contraste que cansa menos sua leitura.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className="rounded-[2px] border border-[var(--accent)] dark:border-[var(--border)] bg-[#F1EFE7] text-[#182D3B] p-3.5 text-left space-y-1 cursor-pointer transition-colors hover:border-[var(--accent)]"
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Sun className="h-3.5 w-3.5 text-[#A88A52]" />
                  <span>Manual de Campo</span>
                </div>
                <p className="text-[11px] text-[#4B5B66]">
                  Tema claro · Marfim & Azul-noite
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className="rounded-[2px] border border-[var(--border)] dark:border-[var(--accent)] bg-[#0E1B24] text-[#F1EFE7] p-3.5 text-left space-y-1 cursor-pointer transition-colors hover:border-[#C5A462]"
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Moon className="h-3.5 w-3.5 text-[#C5A462]" />
                  <span>Comando Tático</span>
                </div>
                <p className="text-[11px] text-[#A4B4BF]">
                  Tema escuro · Azul-noite & Latão
                </p>
              </button>
            </div>
          </section>

          <section className="border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-4">
            <div className="space-y-0.5 border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-semibold tracking-tight">
                Conta e acesso
              </h2>
              <p className="font-mono text-[11px] text-[var(--tactical)]">
                {isStaff ? 'Admin · Candidato' : 'Candidato'}
              </p>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/banco"
                className="flex items-center justify-between gap-2 rounded-[2px] border border-[var(--border)] px-3.5 py-2.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:bg-[var(--surface-elevated)] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Database className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                  Acervo e busca de questões
                </span>
                <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                  /banco
                </span>
              </Link>

              <Button
                type="button"
                variant="outline"
                className="w-full justify-start text-[var(--danger)] border-[var(--danger)]/40 hover:bg-[var(--danger)]/10"
                onClick={() => void handleSignOut()}
              >
                <LogOut className="h-4 w-4" />
                Sair da conta
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
