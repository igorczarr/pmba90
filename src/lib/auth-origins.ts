const SAFE_HOST_PATTERN = /^[a-zA-Z0-9.-]+(:\d+)?$/;

export function normalizeOrigin(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function resolveAuthBaseUrl(
  env: Record<string, string | undefined>
): string | undefined {
  const explicit =
    normalizeOrigin(env.BETTER_AUTH_URL) ??
    normalizeOrigin(env.NEXT_PUBLIC_APP_URL);
  if (explicit) return explicit;

  if (env.VERCEL_ENV === 'production') {
    const productionUrl = normalizeOrigin(env.VERCEL_PROJECT_PRODUCTION_URL);
    if (productionUrl) return productionUrl;
  }

  const vercelUrl = normalizeOrigin(env.VERCEL_URL);
  if (vercelUrl) return vercelUrl;

  return env.NODE_ENV !== 'production' ? 'http://localhost:3000' : undefined;
}

/**
 * Derives the target server's own origin from forwarding/host headers or request.url.
 * Never reads the client-supplied `Origin` header, preserving CSRF protection.
 */
export function resolveRequestServerOrigin(request?: Request): string | null {
  if (!request) return null;

  const rawHost =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host')?.trim() ||
    '';

  if (rawHost && SAFE_HOST_PATTERN.test(rawHost)) {
    const rawProto = request.headers
      .get('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim()
      .toLowerCase();

    let proto: 'http' | 'https' = 'https';
    if (rawProto === 'http' || rawProto === 'https') {
      proto = rawProto;
    } else {
      try {
        const urlProto = new URL(request.url).protocol;
        proto = urlProto === 'http:' ? 'http' : 'https';
      } catch {
        proto = 'https';
      }
    }

    const derived = normalizeOrigin(`${proto}://${rawHost}`);
    if (derived) return derived;
  }

  return normalizeOrigin(request.url);
}

export function resolveTrustedOrigins(
  env: Record<string, string | undefined>,
  request?: Request
): string[] {
  const origins = new Set<string>();

  const candidates: Array<string | undefined> = [
    env.BETTER_AUTH_URL,
    env.NEXT_PUBLIC_APP_URL,
    env.VERCEL_URL,
    env.VERCEL_BRANCH_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) origins.add(normalized);
  }

  if (env.BETTER_AUTH_TRUSTED_ORIGINS) {
    for (const entry of env.BETTER_AUTH_TRUSTED_ORIGINS.split(',')) {
      const normalized = normalizeOrigin(entry);
      if (normalized) origins.add(normalized);
    }
  }

  const serverOrigin = resolveRequestServerOrigin(request);
  if (serverOrigin) {
    origins.add(serverOrigin);
  }

  if (env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
  }

  return Array.from(origins);
}
