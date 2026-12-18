import type { JwksSource, PublicJwk } from './types';

/*
 * Verificación del JWT de Supabase con WebCrypto, sin dependencias. Supabase firma con clave
 * asimétrica (ES256) y publica las claves en /auth/v1/.well-known/jwks.json. Se aceptan ES256 y
 * RS256; nunca HS256 (sería la clave secreta compartida) ni «none».
 *
 * Límite conocido y aceptado (18-dic): un token sigue siendo válido hasta que vence (1 hora), aunque
 * se cierre la sesión o se quite el rol. Para un empleado no importa: sus permisos se consultan en
 * Supabase en cada solicitud (permissions.ts), así que quitárselos vale de inmediato.
 */

/** Roles del panel (app_metadata.role, que solo asigna el servidor). */
export type PanelRole = 'admin' | 'employee';

export type AuthResult =
  | { ok: true; userId: string; role: PanelRole; token: string }
  | { ok: false; status: 401 | 403; reason: string };

type JwtHeader = { alg?: unknown; kid?: unknown; typ?: unknown };
type JwtPayload = {
  sub?: unknown;
  exp?: unknown;
  nbf?: unknown;
  iss?: unknown;
  aud?: unknown;
  app_metadata?: { role?: unknown } | null;
};

const ALGORITHMS = {
  ES256: {
    import: { name: 'ECDSA', namedCurve: 'P-256' },
    verify: { name: 'ECDSA', hash: 'SHA-256' },
  },
  RS256: {
    import: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    verify: { name: 'RSASSA-PKCS1-v1_5' },
  },
} as const;

type Algorithm = keyof typeof ALGORITHMS;

/** Margen para relojes desfasados (segundos). */
const CLOCK_SKEW = 30;

export function base64UrlDecode(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeJson<T>(part: string): T | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(base64UrlDecode(part)));
    return value && typeof value === 'object' ? (value as T) : null;
  } catch {
    return null;
  }
}

const fail = (status: 401 | 403, reason: string): AuthResult => ({ ok: false, status, reason });

async function findKey(jwks: JwksSource, kid: string): Promise<PublicJwk | null> {
  const match = (keys: PublicJwk[]) => keys.find((key) => key.kid === kid) ?? null;
  // Una clave nueva (rotación en Supabase) todavía no está en la copia guardada: se pide de nuevo
  return match(await jwks()) ?? match(await jwks({ refresh: true }));
}

/**
 * Comprueba `Authorization: Bearer <JWT>`: firma con las claves públicas de Supabase, vencimiento,
 * emisor (`<SUPABASE_URL>/auth/v1`) y audiencia (`authenticated`). Sin token válido: 401. Con token
 * válido pero sin rol del panel (`app_metadata.role` admin o employee): 403.
 */
export async function verifyPanelUser(
  authorization: string | null,
  options: { supabaseUrl: string; jwks: JwksSource; now: number },
): Promise<AuthResult> {
  const token = /^Bearer\s+(\S+)$/i.exec(authorization ?? '')?.[1];
  if (!token) return fail(401, 'Falta el token');
  const parts = token.split('.');
  if (parts.length !== 3) return fail(401, 'Token mal formado');
  const [headerPart, payloadPart, signaturePart] = parts as [string, string, string];

  const header = decodeJson<JwtHeader>(headerPart);
  const payload = decodeJson<JwtPayload>(payloadPart);
  if (!header || !payload) return fail(401, 'Token mal formado');
  if (typeof header.alg !== 'string' || !(header.alg in ALGORITHMS)) {
    return fail(401, 'Algoritmo no admitido');
  }
  if (typeof header.kid !== 'string') return fail(401, 'Token sin kid');
  const alg = header.alg as Algorithm;

  let jwk: PublicJwk | null;
  try {
    jwk = await findKey(options.jwks, header.kid);
  } catch {
    return fail(401, 'No se pudieron leer las claves públicas');
  }
  if (!jwk || (jwk.alg && jwk.alg !== alg)) return fail(401, 'Clave desconocida');

  let valid = false;
  try {
    const key = await crypto.subtle.importKey('jwk', jwk, ALGORITHMS[alg].import, false, [
      'verify',
    ]);
    valid = await crypto.subtle.verify(
      ALGORITHMS[alg].verify,
      key,
      base64UrlDecode(signaturePart),
      new TextEncoder().encode(`${headerPart}.${payloadPart}`),
    );
  } catch {
    valid = false;
  }
  if (!valid) return fail(401, 'Firma inválida');

  const issuer = `${options.supabaseUrl.replace(/\/+$/, '')}/auth/v1`;
  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (typeof payload.exp !== 'number' || payload.exp + CLOCK_SKEW <= options.now) {
    return fail(401, 'Token vencido');
  }
  if (typeof payload.nbf === 'number' && payload.nbf - CLOCK_SKEW > options.now) {
    return fail(401, 'Token aún no válido');
  }
  if (payload.iss !== issuer) return fail(401, 'Emisor incorrecto');
  if (!audiences.includes('authenticated')) return fail(401, 'Audiencia incorrecta');
  if (typeof payload.sub !== 'string') return fail(401, 'Token sin usuario');
  const role = payload.app_metadata?.role;
  if (role !== 'admin' && role !== 'employee') return fail(403, 'Sin acceso al panel');
  return { ok: true, userId: payload.sub, role, token };
}

/** Claves de Supabase guardadas en memoria del Worker unos minutos. */
export function createJwksSource(
  supabaseUrl: string,
  fetchImpl: typeof fetch = fetch,
  ttlMs = 10 * 60_000,
  minRefreshMs = 30_000,
): JwksSource {
  let cached: { keys: PublicJwk[]; at: number } | null = null;
  const url = `${supabaseUrl.replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json`;
  return async ({ refresh = false } = {}) => {
    const now = Date.now();
    const age = cached ? now - cached.at : Infinity;
    // Pedirlas de nuevo a la fuerza tiene un mínimo de espera: un kid inventado no las pide cada vez
    if (cached && age < ttlMs && (!refresh || age < minRefreshMs)) return cached.keys;
    const response = await fetchImpl(url);
    if (!response.ok) throw new Error(`JWKS: HTTP ${response.status}`);
    const body = (await response.json()) as { keys?: unknown };
    const keys = Array.isArray(body.keys) ? (body.keys as PublicJwk[]) : [];
    cached = { keys, at: now };
    return keys;
  };
}
