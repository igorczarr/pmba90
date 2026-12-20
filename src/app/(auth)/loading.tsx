import { TacticalPreloader } from '@/components/brand/tactical-preloader';

export default function AuthLoading() {
  return (
    <TacticalPreloader
      variant="fullscreen"
      tone="navy"
      label="Preparando acesso seguro"
    />
  );
}
