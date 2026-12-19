'use client';

import {
  Bell,
  Database,
  LogOut,
  Moon,
  Search,
  Settings,
  Sun,
  Target,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useClerk } from '@clerk/nextjs';
import { cn } from '@/lib/utils';
import type { ShellNotification } from './nav-items';

interface TopHeaderUser {
  name: string;
  email: string;
  image?: string | null;
  role: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PM';
  if (parts.length === 1) return (parts[0] ?? 'PM').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

export function TopHeader({
  user,
  notifications,
}: {
  user: TopHeaderUser;
  notifications: ShellNotification[];
}) {
  const router = useRouter();
  const { signOut } = useClerk();
  const { theme, setTheme } = useTheme();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [openMenu, setOpenMenu] = useState<'notifications' | 'profile' | null>(
    null
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    setOpenMenu(null);
    router.push(trimmed ? `/banco?q=${encodeURIComponent(trimmed)}` : '/banco');
  }

  async function handleSignOut() {
    setOpenMenu(null);
    await signOut({ redirectUrl: '/login' });
  }

  return (
    <>
      {openMenu && (
        <div
          className="fixed inset-0 z-20"
          aria-hidden="true"
          onClick={() => setOpenMenu(null)}
        />
      )}

      <header className="sticky top-0 z-30 bg-[var(--bg)]">
        <div className="mx-auto max-w-[1440px] h-16 px-4 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-3">
          {/* Left: Notifications + minimal brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                aria-label="Notificações"
                aria-expanded={openMenu === 'notifications'}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenMenu((prev) =>
                    prev === 'notifications' ? null : 'notifications'
                  )
                }
                className={cn(
                  'relative h-9 w-9 rounded-full border border-[var(--border)] bg-[var(--surface)] surface-panel inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors duration-150 cursor-pointer',
                  openMenu === 'notifications' &&
                    'border-[var(--border-strong)] text-[var(--fg)]'
                )}
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] font-mono text-[10px] font-semibold leading-4 text-center">
                    {notifications.length}
                  </span>
                )}
              </button>

              {openMenu === 'notifications' && (
                <div
                  role="menu"
                  aria-label="Notificações"
                  className="absolute left-0 top-11 z-40 w-72 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] surface-dock p-1.5"
                >
                  <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)] border-b border-[var(--border)]">
                    Notificações
                  </p>
                  {notifications.length === 0 ? (
                    <p className="px-2.5 py-4 text-xs text-[var(--fg-muted)]">
                      Nenhuma pendência no momento.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border)]">
                      {notifications.map((n) => (
                        <li key={n.id}>
                          <Link
                            href={n.href}
                            role="menuitem"
                            onClick={() => setOpenMenu(null)}
                            className="block rounded-[4px] px-2.5 py-2.5 hover:bg-[var(--surface-elevated)] transition-colors"
                          >
                            <p
                              className={cn(
                                'text-xs font-semibold',
                                n.tone === 'warning'
                                  ? 'text-[var(--warning)]'
                                  : 'text-[var(--accent)]'
                              )}
                            >
                              {n.title}
                            </p>
                            <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                              {n.detail}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <Link
              href="/"
              aria-label="PMBA90 — Início"
              className="flex items-center hover:opacity-90 transition-opacity"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/symbol-90.png"
                alt="PMBA90"
                className="h-7 w-auto sm:hidden object-contain"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/logo-primary.png"
                alt="PMBA90 — 90 dias de preparação para a PMBA"
                className="hidden sm:block dark:hidden h-8 w-auto object-contain"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/logo-white.png"
                alt="PMBA90 — 90 dias de preparação para a PMBA"
                className="hidden dark:sm:block h-8 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Center: Floating search bar with "/" shortcut */}
          <form onSubmit={handleSearch} className="flex-1 max-w-md min-w-0">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--fg-muted)]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar questões, código ou matéria..."
                aria-label="Buscar questões, código ou matéria"
                className="w-full h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] surface-panel pl-9 pr-10 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--accent)] focus:outline-none transition-colors"
              />
              <kbd className="hidden sm:inline-flex pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 items-center rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                /
              </kbd>
            </div>
          </form>

          {/* Right: Theme toggle + Profile photo/avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Alternar tema"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-9 w-9 rounded-full border border-[var(--border)] bg-[var(--surface)] surface-panel inline-flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors duration-150 cursor-pointer"
            >
              <Sun className="h-4 w-4 hidden dark:block" />
              <Moon className="h-4 w-4 block dark:hidden" />
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Menu do perfil"
                aria-expanded={openMenu === 'profile'}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenMenu((prev) => (prev === 'profile' ? null : 'profile'))
                }
                className="h-9 w-9 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] surface-panel overflow-hidden inline-flex items-center justify-center cursor-pointer transition-[border-color,transform] duration-150 hover:border-[var(--accent)] active:scale-95"
              >
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-mono text-[11px] font-semibold text-[var(--fg)]">
                    {getInitials(user.name)}
                  </span>
                )}
              </button>

              {openMenu === 'profile' && (
                <div
                  role="menu"
                  aria-label="Menu do perfil"
                  className="absolute right-0 top-11 z-40 w-60 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] surface-dock py-1"
                >
                  <div className="px-3.5 py-2.5 border-b border-[var(--border)]">
                    <p className="text-xs font-semibold truncate text-[var(--fg)]">
                      {user.name}
                    </p>
                    <p className="text-[11px] truncate text-[var(--fg-muted)]">
                      {user.email}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--tactical)] mt-1">
                      {user.role === 'admin' ? 'Admin · Candidato' : 'Candidato'}
                    </p>
                  </div>
                  <Link
                    href="/missoes"
                    role="menuitem"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--fg)] hover:bg-[var(--surface-elevated)] transition-colors"
                  >
                    <Target className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>Patentes & Missões</span>
                  </Link>
                  <Link
                    href="/configuracoes"
                    role="menuitem"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--fg)] hover:bg-[var(--surface-elevated)] transition-colors"
                  >
                    <Settings className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                    <span>Configurações</span>
                  </Link>
                  {(user.role === 'admin' || user.role === 'reviewer') && (
                    <Link
                      href="/banco"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--fg)] hover:bg-[var(--surface-elevated)] transition-colors"
                    >
                      <Database className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                      <span>Banco de questões</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSignOut()}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--danger)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sair</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
