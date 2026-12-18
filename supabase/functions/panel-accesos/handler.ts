/*
 * Edge Function «panel-accesos» (requerimientos v2.14): lo que toca Supabase Auth en «Accesos».
 * Solo el administrador la usa: verifica el JWT de quien llama (getClaims, con las claves públicas
 * del proyecto) y exige app_metadata.role = 'admin'. La clave secreta vive en Supabase (variable
 * por omisión de las Edge Functions): nunca en el navegador ni en el repositorio.
 *
 * Esta parte no importa nada de Deno ni de npm: recibe sus dependencias (index.ts las arma con
 * supabase-js) para probarla con Vitest.
 */

export type StaffAction =
  | { action: 'crear'; email: string; displayName: string; mode: 'invitacion' | 'temporal' }
  | { action: 'desactivar' | 'reactivar' | 'retirar'; userId: string };

/** Falla de Auth reducida a lo que se necesita para elegir el mensaje. */
export type AuthApiFailure = { status: number; code: string | null; message: string };

export type Result<T> = { ok: true; value: T } | { ok: false; failure: AuthApiFailure };

/** Lo que la función usa de Supabase (Auth admin y tablas, con la clave secreta). */
export type StaffBackend = {
  /** Claims del JWT verificado, o null si no es válido. */
  verify(token: string): Promise<{ sub: string; role: string | null } | null>;
  isAdminEmail(email: string): Promise<boolean>;
  /** Usuario con ese correo (sin distinguir mayúsculas), si existe. */
  findUserByEmail(email: string): Promise<{ id: string } | null>;
  invite(email: string, displayName: string, redirectTo: string): Promise<Result<{ id: string }>>;
  createWithPassword(
    email: string,
    password: string,
    displayName: string,
  ): Promise<Result<{ id: string }>>;
  setEmployeeRole(userId: string): Promise<Result<null>>;
  insertStaff(row: {
    userId: string;
    displayName: string;
    mustChangePassword: boolean;
    createdBy: string;
  }): Promise<boolean>;
  isStaff(userId: string): Promise<boolean>;
  setActive(userId: string, active: boolean): Promise<boolean>;
  /** Bloquea (o desbloquea) la cuenta en Auth: sin sesión nueva ni renovación. */
  setBanned(userId: string, banned: boolean): Promise<Result<null>>;
  deleteUser(userId: string): Promise<Result<null>>;
};

export type HandlerDeps = {
  /** Acceso a Supabase; se arma al atender (si falta la clave secreta, responde «error»). */
  backend: () => StaffBackend;
  /** Contraseña temporal nueva (16 caracteres sin ambiguos). */
  newPassword: () => string;
};

/** Orígenes del panel que pueden llamar a la función (CORS) y a los que vuelve la invitación. */
export const ALLOWED_ORIGINS = [
  'https://motorepuestoscanos.com',
  'https://motorepuestoscanos.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
] as const;
const DEFAULT_ORIGIN = ALLOWED_ORIGINS[0];
export const SET_PASSWORD_PATH = '/admin/definir-clave';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DISPLAY_NAME_MAX = 80;

/** Códigos de error estables: el panel elige el mensaje con ellos. */
export type ErrorCode =
  | 'no_autenticado'
  | 'solo_administrador'
  | 'datos_invalidos'
  | 'correo_existente'
  | 'correo_de_administrador'
  | 'limite_correo'
  | 'correo_no_enviado'
  | 'no_encontrado'
  | 'error';

const STATUS: Record<ErrorCode, number> = {
  no_autenticado: 401,
  solo_administrador: 403,
  datos_invalidos: 400,
  correo_existente: 409,
  correo_de_administrador: 409,
  limite_correo: 429,
  correo_no_enviado: 502,
  no_encontrado: 404,
  error: 500,
};

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && (ALLOWED_ORIGINS as readonly string[]).includes(origin);
  return {
    ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function reply(origin: string | null, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      'Content-Type': 'application/json; charset=utf-8',
      // La contraseña temporal sale una sola vez: que nada la guarde
      'Cache-Control': 'no-store',
    },
  });
}

const fail = (origin: string | null, code: ErrorCode) =>
  reply(origin, STATUS[code], { error: code });

/** ¿La falla de Auth es por el correo (límite de envío o el servidor de correo)? */
export function emailFailure(
  failure: AuthApiFailure,
): 'limite_correo' | 'correo_no_enviado' | null {
  if (failure.status === 429 || failure.code === 'over_email_send_rate_limit')
    return 'limite_correo';
  if (/email|smtp|mail/i.test(failure.message) && failure.status >= 500) return 'correo_no_enviado';
  return null;
}

const alreadyExists = (failure: AuthApiFailure) =>
  failure.code === 'email_exists' || failure.code === 'user_already_exists';

/** Lee y valida el cuerpo. Devuelve null si no es una acción válida. */
export function parseAction(body: unknown): StaffAction | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (b.action === 'crear') {
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
    const displayName = typeof b.displayName === 'string' ? b.displayName.trim() : '';
    if (!EMAIL.test(email) || email.length > 254) return null;
    if (displayName.length < 1 || displayName.length > DISPLAY_NAME_MAX) return null;
    if (b.mode !== 'invitacion' && b.mode !== 'temporal') return null;
    return { action: 'crear', email, displayName, mode: b.mode };
  }
  if (b.action === 'desactivar' || b.action === 'reactivar' || b.action === 'retirar') {
    if (typeof b.userId !== 'string' || !UUID.test(b.userId)) return null;
    return { action: b.action, userId: b.userId };
  }
  return null;
}

async function create(
  action: Extract<StaffAction, { action: 'crear' }>,
  adminId: string,
  origin: string | null,
  backend: StaffBackend,
  newPassword: () => string,
): Promise<Response> {
  if (await backend.isAdminEmail(action.email)) return fail(origin, 'correo_de_administrador');
  if (await backend.findUserByEmail(action.email)) return fail(origin, 'correo_existente');

  const temporary = action.mode === 'temporal' ? newPassword() : null;
  const redirectBase =
    origin && (ALLOWED_ORIGINS as readonly string[]).includes(origin) ? origin : DEFAULT_ORIGIN;
  const created = temporary
    ? await backend.createWithPassword(action.email, temporary, action.displayName)
    : await backend.invite(action.email, action.displayName, `${redirectBase}${SET_PASSWORD_PATH}`);

  if (!created.ok) {
    // Otra alta con el mismo correo ganó la carrera: esa cuenta no es nuestra, no se toca
    if (alreadyExists(created.failure)) return fail(origin, 'correo_existente');
    // Si Auth alcanzó a crear la cuenta antes de fallar el correo, no se deja a medias (el correo
    // no existía al empezar, así que esa cuenta la creó esta llamada)
    const leftover = await backend.findUserByEmail(action.email);
    if (leftover) await backend.deleteUser(leftover.id);
    return fail(origin, emailFailure(created.failure) ?? 'error');
  }

  const userId = created.value.id;
  const role = temporary ? { ok: true as const } : await backend.setEmployeeRole(userId);
  const saved =
    role.ok &&
    (await backend.insertStaff({
      userId,
      displayName: action.displayName,
      mustChangePassword: temporary !== null,
      createdBy: adminId,
    }));
  if (!saved) {
    await backend.deleteUser(userId);
    return fail(origin, 'error');
  }
  return reply(origin, 201, {
    userId,
    mode: action.mode,
    ...(temporary ? { temporaryPassword: temporary } : {}),
  });
}

async function update(
  action: Exclude<StaffAction, { action: 'crear' }>,
  origin: string | null,
  backend: StaffBackend,
): Promise<Response> {
  // Solo cuentas de empleados: nunca un administrador
  if (!(await backend.isStaff(action.userId))) return fail(origin, 'no_encontrado');
  if (action.action === 'retirar') {
    const removed = await backend.deleteUser(action.userId);
    return removed.ok ? reply(origin, 200, { userId: action.userId }) : fail(origin, 'error');
  }
  const active = action.action === 'reactivar';
  // Primero la bandera (has_permission deja de dar acceso en la consulta siguiente), luego Auth
  if (!(await backend.setActive(action.userId, active))) return fail(origin, 'error');
  const banned = await backend.setBanned(action.userId, !active);
  if (!banned.ok) return fail(origin, 'error');
  return reply(origin, 200, { userId: action.userId, active });
}

export async function handle(request: Request, deps: HandlerDeps): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (request.method !== 'POST') return reply(origin, 405, { error: 'metodo' });

  let backend: StaffBackend;
  try {
    backend = deps.backend();
  } catch {
    return fail(origin, 'error');
  }

  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  const claims = token ? await backend.verify(token).catch(() => null) : null;
  if (!claims) return fail(origin, 'no_autenticado');
  if (claims.role !== 'admin') return fail(origin, 'solo_administrador');

  const action = parseAction(await request.json().catch(() => null));
  if (!action) return fail(origin, 'datos_invalidos');
  try {
    return action.action === 'crear'
      ? await create(action, claims.sub, origin, backend, deps.newPassword)
      : await update(action, origin, backend);
  } catch {
    return fail(origin, 'error');
  }
}

/** Contraseña temporal: 16 caracteres sin los que se confunden (0/O, 1/l/I). */
export const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export function generatePassword(
  random: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>,
  length = 16,
): string {
  const max = 256 - (256 % PASSWORD_ALPHABET.length); // sin sesgo
  let result = '';
  while (result.length < length) {
    for (const byte of random(new Uint8Array(length))) {
      if (byte < max && result.length < length) {
        result += PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length];
      }
    }
  }
  return result;
}
