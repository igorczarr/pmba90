'use client';

import { useState } from 'react';
import { CheckCircle2, Plus, Share2, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { ShareCardModal } from '@/components/behavior/share-card-modal';
import {
  StreakTrackerPanel,
  type StreakTrackerData,
} from '@/components/behavior/streak-tracker-panel';
import type { ShareCardPayload } from '@/lib/share-card-text';
import {
  PROFILE_PRESETS,
  STUDY_PROFILE_TIERS,
  WEEKDAY_LABELS,
  type StudyProfileTier,
} from '@/modules/behavior/profile-schema';
import {
  PEDAGOGICAL_LEVELS,
  XP_SOURCE_LABELS,
} from '@/modules/behavior/gamification';
import { RankInsignia } from '@/components/behavior/rank-insignia';
import { cn } from '@/lib/utils';

export interface MissionsHubData {
  profile: {
    userId: string;
    profileTier: StudyProfileTier;
    dailyMinutesTarget: number;
    dailyQuestionsTarget: number;
    weeklyDaysTarget: number;
    scheduledRestWeekday: number | null;
    implementationIntentions: Array<{
      id: string;
      trigger: string;
      action: string;
      durationMinutes: number;
    }>;
  };
  streak: StreakTrackerData;
  missions: Array<{
    id: string;
    scope: string;
    title: string;
    description: string;
    currentCount: number;
    targetCount: number;
    xpReward: number;
    status: string;
    periodKey: string;
  }>;
  totalXp: number;
  levelProgress: {
    current: {
      level: number;
      code: string;
      name: string;
      corps: string;
      minXp: number;
      milestoneLabel: string;
    };
    next: {
      level: number;
      code: string;
      name: string;
      corps: string;
      minXp: number;
      milestoneLabel: string;
    } | null;
    xpProgressPct: number;
    xpToNext: number;
    missingMilestones: string[];
  };
  achievements: Array<{
    code: string;
    title: string;
    description: string;
    category: string;
    unlocked: boolean;
    current: number;
    target: number;
    awardedAt: string | null;
  }>;
  recentXp: Array<{
    id: string;
    sourceType: string;
    xpAmount: number;
    createdAt: string;
    metadata: Record<string, unknown> | null;
  }>;
}

const SCOPE_LABELS: Record<string, string> = {
  daily: 'Diária',
  weekly: 'Semanal',
  mastery: 'Domínio',
};

export function MissionsHub({
  initialData,
  userName,
}: {
  initialData: MissionsHubData;
  userName?: string;
}) {
  const [activeTab, setActiveTab] = useState<'missoes' | 'plano' | 'niveis'>('missoes');
  const [profile, setProfile] = useState(initialData.profile);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);

  const [newTrigger, setNewTrigger] = useState('');
  const [newAction, setNewAction] = useState('Iniciar sessão de questões inéditas');
  const [newMinutes, setNewMinutes] = useState(25);

  async function persistProfile(next: typeof profile) {
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/v1/behavior/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileTier: next.profileTier,
          dailyMinutesTarget: next.dailyMinutesTarget,
          dailyQuestionsTarget: next.dailyQuestionsTarget,
          weeklyDaysTarget: next.weeklyDaysTarget,
          scheduledRestWeekday: next.scheduledRestWeekday,
          implementationIntentions: next.implementationIntentions,
        }),
      });
      if (res.ok) {
        setProfile(next);
        setSaveMsg('Preferências salvas.');
      } else {
        setSaveMsg('Não foi possível salvar.');
      }
    } finally {
      setSaving(false);
    }
  }

  function handleSelectPreset(tier: StudyProfileTier) {
    const p = PROFILE_PRESETS[tier];
    void persistProfile({
      ...profile,
      profileTier: p.tier,
      dailyMinutesTarget: p.dailyMinutesTarget,
      dailyQuestionsTarget: p.dailyQuestionsTarget,
      weeklyDaysTarget: p.weeklyDaysTarget,
    });
  }

  function handleAddIntention() {
    if (newTrigger.trim().length < 3 || newAction.trim().length < 3) return;
    if (profile.implementationIntentions.length >= 5) return;
    const next = {
      ...profile,
      implementationIntentions: [
        ...profile.implementationIntentions,
        {
          id: `int-${Date.now()}`,
          trigger: newTrigger.trim(),
          action: newAction.trim(),
          durationMinutes: newMinutes,
        },
      ],
    };
    setNewTrigger('');
    void persistProfile(next);
  }

  function handleRemoveIntention(id: string) {
    const next = {
      ...profile,
      implementationIntentions: profile.implementationIntentions.filter(
        (i) => i.id !== id
      ),
    };
    void persistProfile(next);
  }

  return (
    <div className="space-y-9 animate-enter">
      <header className="space-y-1.5 border-b border-[var(--border)] pb-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
          Carreira e rotina
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Missões, Metas & Conquistas
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Sua patente evolui com constância, questões inéditas e simulados. Sem atalhos.
        </p>
      </header>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Seções de missões e metas"
        className="flex flex-wrap gap-6 border-b border-[var(--border)]"
      >
        {(
          [
            ['missoes', 'Missões & Metas'],
            ['plano', 'Plano por Contexto'],
            ['niveis', 'Patentes & Condecorações'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'pb-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
              activeTab === id
                ? 'border-[var(--accent)] text-[var(--fg)]'
                : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {saveMsg && (
        <p className="text-xs font-mono text-[var(--success)] flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {saveMsg}
        </p>
      )}

      {/* TAB 1: MISSÕES & METAS */}
      {activeTab === 'missoes' && (
        <div className="space-y-6">
          <StreakTrackerPanel
            streak={initialData.streak}
            onShare={() =>
              setSharePayload({
                kind: 'streak',
                userName,
                currentStreak: initialData.streak.currentStreak,
                longestStreak: initialData.streak.longestStreak,
                totalStudiedDays90d: initialData.streak.totalStudiedDays90d,
                totalPracticedDays90d: initialData.streak.totalPracticedDays90d,
                totalBothDays90d: initialData.streak.totalBothDays90d,
                activeLearningDays30d: initialData.streak.activeLearningDays30d,
                todayStudied: initialData.streak.todayStudied,
                todayPracticed: initialData.streak.todayPracticed,
                rankName: initialData.levelProgress.current.name,
                rankCode: initialData.levelProgress.current.code,
                recentDays: initialData.streak.dailyHeatmap90d.slice(-14),
              })
            }
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <section className="xl:col-span-7 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
              <h2 className="text-sm font-semibold">Central de missões</h2>
              <span className="font-mono text-xs text-[var(--fg-muted)]">
                Sequência: {initialData.streak.currentStreak}d · recorde {initialData.streak.longestStreak}d
              </span>
            </div>
            <ul className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)] surface-panel">
              {initialData.missions.map((m) => {
                const pct = Math.min(
                  100,
                  Math.round((m.currentCount / Math.max(1, m.targetCount)) * 100)
                );
                const scopeLabel = SCOPE_LABELS[m.scope] ?? m.scope;
                return (
                  <li key={m.id} className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={m.scope === 'mastery' ? 'tactical' : 'neutral'}
                        >
                          {scopeLabel}
                        </Badge>
                        <span className="text-sm font-semibold">{m.title}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span>
                          {m.currentCount}/{m.targetCount}
                        </span>
                        <span className="text-[var(--accent)]">+{m.xpReward} XP</span>
                        <Badge
                          variant={m.status === 'completed' ? 'success' : 'warning'}
                        >
                          {m.status === 'completed' ? 'Concluída' : 'Em andamento'}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Compartilhar meta ${m.title}`}
                          title="Compartilhar meta"
                          onClick={() =>
                            setSharePayload({
                              kind: 'goal',
                              userName,
                              scopeLabel,
                              title: m.title,
                              description: m.description,
                              currentCount: m.currentCount,
                              targetCount: m.targetCount,
                              xpReward: m.xpReward,
                              completed: m.status === 'completed',
                              currentStreak: initialData.streak.currentStreak,
                            })
                          }
                        >
                          <Share2 className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--fg-muted)]">{m.description}</p>
                    <Progress
                      value={pct}
                      barClassName={
                        m.status === 'completed'
                          ? 'bg-[var(--success)]'
                          : 'bg-[var(--accent)]'
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="xl:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold border-b border-[var(--border)] pb-2">
              Perfil de meta diária
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-[var(--border)] border border-[var(--border)] surface-panel">
              {STUDY_PROFILE_TIERS.map((tier) => {
                const preset = PROFILE_PRESETS[tier];
                const active = profile.profileTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    disabled={saving}
                    onClick={() => handleSelectPreset(tier)}
                    className={cn(
                      'bg-[var(--surface)] p-4 text-left space-y-1.5 cursor-pointer transition-colors',
                      active
                        ? 'bg-[var(--accent)]/12 border-t-2 border-t-[var(--accent)]'
                        : 'hover:bg-[var(--surface-elevated)]/60 border-t-2 border-t-transparent'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{preset.label}</span>
                      <span className="font-mono text-xs text-[var(--accent)]">
                        {preset.dailyMinutesTarget}m
                      </span>
                    </div>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      {preset.description}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--fg-muted)]">
                      {preset.dailyQuestionsTarget}q/dia · {preset.weeklyDaysTarget}d/sem
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
          </div>
        </div>
      )}

      {/* TAB 2: PLANO POR CONTEXTO */}
      {activeTab === 'plano' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-3">
            <h2 className="text-sm font-semibold">
              Dia de descanso programado
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Escolha 1 dia fixo por semana para recuperação sem quebrar sua sequência de preparação.
            </p>
            <select
              value={profile.scheduledRestWeekday ?? ''}
              disabled={saving}
              onChange={(e) => {
                const val = e.target.value === '' ? null : Number(e.target.value);
                void persistProfile({ ...profile, scheduledRestWeekday: val });
              }}
              className="h-9 w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm"
            >
              <option value="">Sem descanso fixo</option>
              {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  {WEEKDAY_LABELS[d]}
                </option>
              ))}
            </select>
          </section>

          <section className="lg:col-span-7 border border-[var(--border)] bg-[var(--surface)] surface-panel p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">
                Intenções de implementação (“Quando X → farei Y”)
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Ancore sua sessão em um gatilho real da sua rotina diária (até 5 regras).
              </p>
            </div>

            {profile.implementationIntentions.length > 0 && (
              <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--surface)]">
                {profile.implementationIntentions.map((it) => (
                  <li
                    key={it.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <p className="leading-relaxed">
                      <span className="text-[var(--fg-muted)]">Quando </span>
                      <span className="font-medium">{it.trigger}</span>
                      <span className="text-[var(--fg-muted)]">, farei </span>
                      <span className="font-medium">{it.action}</span>
                      <span className="font-mono text-xs text-[var(--accent)] ml-2">
                        ({it.durationMinutes} min)
                      </span>
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remover plano"
                      onClick={() => handleRemoveIntention(it.id)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--fg-muted)]" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end pt-2">
              <div className="sm:col-span-5 space-y-1">
                <label htmlFor="int-trigger" className="text-xs text-[var(--fg-muted)]">
                  Quando...
                </label>
                <Input
                  id="int-trigger"
                  value={newTrigger}
                  onChange={(e) => setNewTrigger(e.target.value)}
                  placeholder="Ex.: chegar do trabalho e jantar"
                />
              </div>
              <div className="sm:col-span-4 space-y-1">
                <label htmlFor="int-action" className="text-xs text-[var(--fg-muted)]">
                  Farei...
                </label>
                <Input
                  id="int-action"
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value)}
                />
              </div>
              <div className="sm:col-span-1 space-y-1">
                <label htmlFor="int-min" className="text-xs text-[var(--fg-muted)]">
                  Min
                </label>
                <Input
                  id="int-min"
                  type="number"
                  min={5}
                  max={240}
                  value={newMinutes}
                  onChange={(e) => setNewMinutes(Number(e.target.value))}
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="button"
                  size="sm"
                  className="w-full h-9"
                  disabled={saving || newTrigger.trim().length < 3}
                  onClick={handleAddIntention}
                >
                  <Plus className="h-4 w-4" />
                  Salvar
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: PATENTES & CONDECORAÇÕES */}
      {activeTab === 'niveis' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 space-y-6">
            <section className="border border-[var(--border)] border-l-[3px] border-l-[var(--accent)] bg-[var(--surface)] surface-elevated p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <RankInsignia
                    level={initialData.levelProgress.current.level}
                    size="lg"
                    active
                  />
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--tactical)]">
                      {initialData.levelProgress.current.corps}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-xl font-semibold tracking-tight">
                        {initialData.levelProgress.current.name}
                      </h2>
                      <span className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--fg-muted)]">
                        {initialData.levelProgress.current.code}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col sm:items-end gap-2">
                  <p className="font-mono text-2xl font-semibold text-[var(--accent)]">
                    {initialData.totalXp} XP
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSharePayload({
                        kind: 'rank',
                        userName,
                        level: initialData.levelProgress.current.level,
                        code: initialData.levelProgress.current.code,
                        name: initialData.levelProgress.current.name,
                        corps: initialData.levelProgress.current.corps,
                        totalXp: initialData.totalXp,
                        currentStreak: initialData.streak.currentStreak,
                        nextRankName: initialData.levelProgress.next?.name ?? null,
                      })
                    }
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Compartilhar patente
                  </Button>
                </div>
              </div>
              <Progress value={initialData.levelProgress.xpProgressPct} />
              {initialData.levelProgress.next && (
                <div className="flex items-center gap-2.5 text-xs text-[var(--fg-muted)]">
                  <RankInsignia
                    level={initialData.levelProgress.next.level}
                    size="xs"
                    locked
                  />
                  <p>
                    Próxima patente · {initialData.levelProgress.next.name} —{' '}
                    {initialData.levelProgress.missingMilestones.join(' · ')}
                  </p>
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-sm font-semibold border-b border-[var(--border)] pb-2">
                Hierarquia PMBA
              </h2>
              <div className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)] surface-panel">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                      <th className="py-2.5 px-3 font-medium">Insígnia</th>
                      <th className="py-2.5 px-3 font-medium">Sigla</th>
                      <th className="py-2.5 px-3 font-medium">Patente</th>
                      <th className="py-2.5 px-3 font-medium">Quadro</th>
                      <th className="py-2.5 px-3 font-medium text-right">XP mínimo</th>
                      <th className="py-2.5 px-3 font-medium">Requisito</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {PEDAGOGICAL_LEVELS.map((lvl) => {
                      const isCurrent =
                        lvl.level === initialData.levelProgress.current.level;
                      const isLocked =
                        lvl.level > initialData.levelProgress.current.level;
                      return (
                        <tr
                          key={lvl.level}
                          className={isCurrent ? 'bg-[var(--accent)]/10' : ''}
                        >
                          <td className="py-2 px-3 align-middle">
                            <RankInsignia
                              level={lvl.level}
                              size="sm"
                              active={isCurrent}
                              locked={isLocked}
                            />
                          </td>
                          <td className="py-2.5 px-3 align-middle font-mono font-semibold whitespace-nowrap">
                            {lvl.code}
                          </td>
                          <td className="py-2.5 px-3 align-middle font-medium whitespace-nowrap">
                            {lvl.name}
                            {isCurrent && (
                              <span className="ml-2 font-mono text-[11px] text-[var(--accent)]">
                                atual
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 align-middle text-[var(--fg-muted)] whitespace-nowrap">
                            {lvl.corps}
                          </td>
                          <td className="py-2.5 px-3 align-middle font-mono text-right">
                            {lvl.minXp}
                          </td>
                          <td className="py-2.5 px-3 align-middle text-[var(--fg-muted)]">
                            {lvl.milestoneLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div className="xl:col-span-5 space-y-6">
            <section className="space-y-3">
              <h2 className="text-sm font-semibold border-b border-[var(--border)] pb-2">
                Condecorações ·{' '}
                {initialData.achievements.filter((a) => a.unlocked).length}/
                {initialData.achievements.length}
              </h2>
              <ul className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)] surface-panel">
                {initialData.achievements.map((a) => (
                  <li
                    key={a.code}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-sm text-[var(--fg)]">
                        {a.title}
                      </p>
                      <p className="text-[var(--fg-muted)]">{a.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono">
                      <span>
                        {a.current}/{a.target}
                      </span>
                      <Badge variant={a.unlocked ? 'success' : 'neutral'}>
                        {a.unlocked ? 'Conquistada' : 'Em progresso'}
                      </Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={`Compartilhar conquista ${a.title}`}
                        title="Compartilhar conquista"
                        onClick={() =>
                          setSharePayload({
                            kind: 'achievement',
                            userName,
                            title: a.title,
                            description: a.description,
                            category: a.category,
                            current: a.current,
                            target: a.target,
                            unlocked: a.unlocked,
                            awardedAt: a.awardedAt,
                            rankName: initialData.levelProgress.current.name,
                            rankCode: initialData.levelProgress.current.code,
                          })
                        }
                      >
                        <Share2 className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {initialData.recentXp.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold border-b border-[var(--border)] pb-2">
                  Histórico recente de XP
                </h2>
                <ul className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--surface)] surface-panel">
                  {initialData.recentXp.slice(0, 10).map((x) => (
                    <li
                      key={x.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-[var(--fg-muted)]">
                        {XP_SOURCE_LABELS[x.sourceType] ?? x.sourceType}{' '}
                        <span className="font-mono text-[11px]">
                          · {new Date(x.createdAt).toLocaleString('pt-BR')}
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-[var(--accent)] shrink-0">
                        +{x.xpAmount} XP
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}

      <ShareCardModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />
    </div>
  );
}
