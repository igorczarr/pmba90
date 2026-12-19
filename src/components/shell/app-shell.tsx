'use client';

import type { ReactNode } from 'react';
import { FloatingDock } from './floating-dock';
import type { ShellNotification } from './nav-items';
import { TopHeader } from './top-header';

export function AppShell({
  user,
  notifications = [],
  children,
}: {
  user: { name: string; email: string; image?: string | null; role: string };
  notifications?: ShellNotification[];
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <TopHeader user={user} notifications={notifications} />

      <main className="flex-1 pb-28">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
          {children}
        </div>
      </main>

      <FloatingDock />
    </div>
  );
}
