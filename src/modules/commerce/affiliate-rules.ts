import { isValidBrazilianCpf, normalizeDigits } from './pricing';

export type PixKeyType = 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';

export const RESERVED_AFFILIATE_CODES = new Set([
  'admin',
  'afiliados',
  'api',
  'ativar',
  'banco',
  'cadastro',
  'comprar',
  'configuracoes',
  'desempenho',
  'estudar',
  'hoje',
  'login',
  'missoes',
  'pmba90',
  'resolver',
  'revisoes',
  'simulados',
  'suporte',
]);

export function sanitizeAffiliateCode(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

export function validateAffiliateCode(
  raw: string
): { ok: true; code: string } | { ok: false; message: string } {
  const code = sanitizeAffiliateCode(raw);
  if (code.length < 3 || code.length > 24) {
    return {
      ok: false,
      message: 'O código deve ter entre 3 e 24 letras, números ou hífen.',
    };
  }
  if (RESERVED_AFFILIATE_CODES.has(code)) {
    return { ok: false, message: 'Este código é reservado. Escolha outro.' };
  }
  return { ok: true, code };
}

export function buildDefaultAffiliateCode(
  userName: string,
  randomSuffix: string
): string {
  const firstWord = userName.trim().split(/\s+/)[0] || 'membro';
  const base = sanitizeAffiliateCode(firstWord).slice(0, 14) || 'membro';
  const suffix = sanitizeAffiliateCode(randomSuffix).slice(0, 6) || '90';
  return `${base}-${suffix}`.slice(0, 24);
}

export function validatePixKey(
  type: PixKeyType,
  rawKey: string
): { ok: true; normalized: string } | { ok: false; message: string } {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return { ok: false, message: 'Informe sua chave Pix.' };
  }

  if (type === 'cpf') {
    const digits = normalizeDigits(trimmed);
    if (!isValidBrazilianCpf(digits)) {
      return { ok: false, message: 'CPF inválido para chave Pix.' };
    }
    return { ok: true, normalized: digits };
  }

  if (type === 'cnpj') {
    const digits = normalizeDigits(trimmed);
    if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) {
      return { ok: false, message: 'CNPJ inválido (informe 14 dígitos).' };
    }
    return { ok: true, normalized: digits };
  }

  if (type === 'email') {
    const email = trimmed.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, message: 'E-mail inválido para chave Pix.' };
    }
    return { ok: true, normalized: email };
  }

  if (type === 'phone') {
    const digits = normalizeDigits(trimmed);
    if (digits.length < 10 || digits.length > 13) {
      return {
        ok: false,
        message: 'Telefone inválido (DDD + número, 10 a 13 dígitos).',
      };
    }
    return { ok: true, normalized: digits };
  }

  // random (EVP UUID)
  if (!/^[a-f0-9-]{32,36}$/i.test(trimmed)) {
    return {
      ok: false,
      message: 'Chave aleatória inválida (formato UUID 32–36 caracteres).',
    };
  }
  return { ok: true, normalized: trimmed.toLowerCase() };
}

export function maskBuyerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Candidato';
  const first = parts[0]!;
  if (parts.length === 1) return first;
  const lastInitial = parts[parts.length - 1]![0]?.toUpperCase() ?? '';
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

export function maskPixKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 6) return '••••';
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-3)}`;
}

export interface CommissionBalanceInput {
  status: 'pending' | 'available' | 'paid' | 'reversed';
  commissionCents: number;
  maturesAt: Date;
  payoutId: string | null;
}

export interface AffiliateBalances {
  pendingCents: number;
  availableCents: number;
  requestedCents: number;
  paidCents: number;
  reversedCents: number;
  confirmedSalesCount: number;
  freeAppTarget: number;
  freeAppRemaining: number;
}

export function computeAffiliateBalances(
  commissions: CommissionBalanceInput[],
  now: Date = new Date()
): AffiliateBalances {
  let pendingCents = 0;
  let availableCents = 0;
  let requestedCents = 0;
  let paidCents = 0;
  let reversedCents = 0;
  let confirmedSalesCount = 0;

  for (const c of commissions) {
    if (c.status === 'reversed') {
      reversedCents += c.commissionCents;
      continue;
    }
    confirmedSalesCount += 1;

    if (c.status === 'paid') {
      paidCents += c.commissionCents;
      continue;
    }

    const isMature = c.status === 'available' || c.maturesAt <= now;
    if (!isMature) {
      pendingCents += c.commissionCents;
      continue;
    }

    if (c.payoutId) {
      requestedCents += c.commissionCents;
    } else {
      availableCents += c.commissionCents;
    }
  }

  const freeAppTarget = 3;
  return {
    pendingCents,
    availableCents,
    requestedCents,
    paidCents,
    reversedCents,
    confirmedSalesCount,
    freeAppTarget,
    freeAppRemaining: Math.max(0, freeAppTarget - confirmedSalesCount),
  };
}

export function buildWhatsAppReferralText(referralUrl: string): string {
  return [
    'Tô estudando pro concurso de Soldado PMBA no PMBA90 (1.550+ questões, 30 simulados, apostila com diagramas e revisão FSRS).',
    'Por fora sai R$ 115, mas pelo meu link de indicação sai por R$ 95 (R$ 20 de desconto, acesso de 12 meses sem mensalidade):',
    referralUrl,
  ].join('\n\n');
}
