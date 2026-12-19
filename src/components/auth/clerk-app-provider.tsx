'use client';

import { ClerkProvider } from '@clerk/nextjs';
import type { ReactNode } from 'react';

export function ClerkAppProvider({
  publishableKey,
  children,
}: {
  publishableKey?: string;
  children: ReactNode;
}) {
  if (!publishableKey) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInUrl="/login"
      signUpUrl="/cadastro"
      afterSignOutUrl="/login"
      appearance={{
        variables: {
          colorPrimary: '#7a5a1e',
          colorBackground: '#faf8f2',
          colorForeground: '#1c1b17',
          borderRadius: '4px',
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
