'use client';

import { ClerkLoaded, ClerkLoading, SignIn, SignUp } from '@clerk/nextjs';
import { TacticalPreloader } from '@/components/brand/tactical-preloader';
import { CLERK_AUTH_APPEARANCE } from '@/lib/clerk-appearance';

export function ClerkAuthBox({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  return (
    <div className="w-full">
      <ClerkLoading>
        <TacticalPreloader variant="card" label="Carregando acesso" />
      </ClerkLoading>
      <ClerkLoaded>
        {mode === 'sign-in' ? (
          <SignIn
            path="/login"
            routing="path"
            signUpUrl="/cadastro"
            fallbackRedirectUrl="/"
            appearance={CLERK_AUTH_APPEARANCE}
          />
        ) : (
          <SignUp
            path="/cadastro"
            routing="path"
            signInUrl="/login"
            fallbackRedirectUrl="/"
            appearance={CLERK_AUTH_APPEARANCE}
          />
        )}
      </ClerkLoaded>
    </div>
  );
}
