'use client';

import {
  BarChart3,
  BookOpenCheck,
  Database,
  FileSpreadsheet,
  Home,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Target,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Início', icon: Home },
  { href: '/missoes', label: 'Missões', icon: Target },
  { href: '/resolver', label: 'Resolver', icon: BookOpenCheck },
  { href: '/revisoes', label: 'Revisões', icon: RotateCcw },
  { href: '/simulados', label: 'Simulados', icon: FileSpreadsheet },
  { href: '/desempenho', label: 'Desempenho', icon: BarChart3 },
  { href: '/banco', label: 'Banco', icon: Database },
];

export function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  async function handleSignOut() {
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg)] text-[var(--fg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)]">
        <div className="flex items-center justify-between h-14 px-4 border-b border-[var(--sidebar-border)]">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#d4a843] font-mono text-xs font-semibold text-[#d4a843]">
              90
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-[var(--sidebar-fg)]">
                PMBA 90
              </span>
              <span className="block font-mono text-[10px] text-[var(--sidebar-muted)]">
                SAEB · SD-PM
              </span>
            </div>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Alternar tema"
            className="text-[var(--sidebar-muted)] hover:text-[var(--sidebar-fg)] hover:bg-white/10"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <Sun className="h-4 w-4 hidden dark:block" />
            <Moon className="h-4 w-4 block dark:hidden" />
          </Button>
        </div>

        <nav className="flex-1 py-3 space-y-0.5" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 px-4 py-2 text-sm font-medium border-l-2 transition-colors',
                  active
                    ? 'border-[#d4a843] bg-white/8 text-[#efece2]'
                    : 'border-transparent text-[var(--sidebar-muted)] hover:bg-white/5 hover:text-[var(--sidebar-fg)]'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--sidebar-border)] space-y-2">
          <div className="px-2">
            <p className="text-xs font-medium truncate text-[var(--sidebar-fg)]">{user.name}</p>
            <p className="font-mono text-[10px] text-[var(--sidebar-muted)] truncate">
              {user.role === 'admin' ? 'Admin · Candidato' : 'Candidato'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-[var(--sidebar-muted)] hover:text-[var(--sidebar-fg)] hover:bg-white/10"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4" />
            Sair
          </Button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between h-13 px-4 border-b border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] text-[var(--sidebar-fg)]">
        <Link href="/" className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#d4a843] font-mono text-[11px] font-semibold text-[#d4a843]">
            90
          </span>
          <span className="text-sm font-semibold tracking-tight">PMBA 90</span>
        </Link>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Alternar tema"
            className="text-[var(--sidebar-muted)] hover:text-[var(--sidebar-fg)] hover:bg-white/10"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <Sun className="h-4 w-4 hidden dark:block" />
            <Moon className="h-4 w-4 block dark:hidden" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Sair"
            className="text-[var(--sidebar-muted)] hover:text-[var(--sidebar-fg)] hover:bg-white/10"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-60 pb-20 md:pb-10">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-7 border-t border-[var(--border-strong)] bg-[var(--surface)]"
        aria-label="Navegação móvel"
      >
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center py-2 text-[10px] font-medium border-t-2',
                active
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--fg-muted)]'
              )}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span className="truncate max-w-[54px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
