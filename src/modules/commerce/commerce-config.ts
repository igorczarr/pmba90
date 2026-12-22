export type AsaasEnvironment = 'sandbox' | 'production';

export interface AsaasConfig {
  configured: boolean;
  env: AsaasEnvironment;
  baseUrl: string;
  apiKey: string | null;
  webhookToken: string | null;
}

export interface ResendConfig {
  configured: boolean;
  apiKey: string | null;
  fromEmail: string;
}

export function getAsaasConfig(): AsaasConfig {
  const rawEnv = (process.env.ASAAS_ENV ?? 'sandbox').trim().toLowerCase();
  const env: AsaasEnvironment = rawEnv === 'production' ? 'production' : 'sandbox';
  const apiKey = process.env.ASAAS_API_KEY?.trim() || null;
  const webhookToken = process.env.ASAAS_WEBHOOK_TOKEN?.trim() || null;
  const baseUrl =
    env === 'production'
      ? 'https://api.asaas.com/v3'
      : 'https://api-sandbox.asaas.com/v3';

  return {
    configured: Boolean(apiKey),
    env,
    baseUrl,
    apiKey,
    webhookToken,
  };
}

export function getResendConfig(): ResendConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() || null;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || 'PMBA90 <acesso@pmba90.com.br>';
  return {
    configured: Boolean(apiKey),
    apiKey,
    fromEmail,
  };
}

export function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000');
  return raw.replace(/\/+$/, '');
}
