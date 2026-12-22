import { ptBR } from '@clerk/localizations';
import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata } from 'next';
import '@fontsource/saira-semi-condensed/500.css';
import '@fontsource/saira-semi-condensed/600.css';
import '@fontsource/saira-semi-condensed/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import { ThemeProvider } from '@/components/theme-provider';
import { AnalyticsScripts } from '@/components/analytics/analytics-scripts';
import { CLERK_PROVIDER_APPEARANCE } from '@/lib/clerk-appearance';
import { getClerkEnvStatus } from '@/lib/clerk-env';
import './globals.css';

export const metadata: Metadata = {
  title: 'PMBA90 — 90 Dias de Preparação para a PMBA',
  description:
    'Plataforma adaptativa para Soldado PMBA com diagnóstico E1–E9, repetição espaçada FSRS por habilidade e métricas sem vaidade.',
  icons: {
    icon: '/brand/symbol-90.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { publishableKey, canInitializeClerk } = getClerkEnvStatus();
  const app = (
    <ThemeProvider>
      {children}
      <AnalyticsScripts />
    </ThemeProvider>
  );

  return (
    <html lang="pt-BR" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full bg-[var(--bg)] text-[var(--fg)]">
        {canInitializeClerk && publishableKey ? (
          <ClerkProvider
            publishableKey={publishableKey}
            localization={ptBR}
            signInUrl="/login"
            signUpUrl="/cadastro"
            afterSignOutUrl="/login"
            appearance={CLERK_PROVIDER_APPEARANCE}
          >
            {app}
          </ClerkProvider>
        ) : (
          app
        )}
      </body>
    </html>
  );
}
