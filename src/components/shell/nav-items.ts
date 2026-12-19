import {
  BarChart3,
  BookOpen,
  BookOpenCheck,
  FileSpreadsheet,
  Home,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
  matches: string[];
}

export interface ShellNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
  tone: 'warning' | 'accent';
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Início', icon: Home, matches: ['/'] },
  {
    href: '/estudar',
    label: 'Estudar',
    icon: BookOpen,
    matches: ['/estudar'],
  },
  {
    href: '/resolver',
    label: 'Prática',
    icon: BookOpenCheck,
    matches: ['/resolver', '/revisoes'],
  },
  {
    href: '/simulados',
    label: 'Simulados',
    icon: FileSpreadsheet,
    matches: ['/simulados'],
  },
  {
    href: '/desempenho',
    label: 'Carreira',
    icon: BarChart3,
    matches: ['/desempenho', '/missoes', '/configuracoes', '/banco'],
  },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.href === '/') {
    return pathname === '/';
  }
  return item.matches.some((prefix) => pathname.startsWith(prefix));
}
