// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  emailFailure,
  generatePassword,
  handle,
  PASSWORD_ALPHABET,
  type StaffBackend,
} from './handler.ts';

const ADMIN_ID = 'a0000000-0000-4000-8000-000000000001';
const EMPLOYEE_ID = 'e0000000-0000-4000-8000-000000000001';
const ORIGIN = 'https://motorepuestoscanos.com';
const PASSWORD = 'Abcdefgh23456789';

function fakeBackend(overrides: Partial<StaffBackend> = {}): StaffBackend {
  return {
    verify: vi.fn(async (token: string) =>
      token === 'admin'
        ? { sub: ADMIN_ID, role: 'admin' }
        : token === 'empleado'
          ? { sub: EMPLOYEE_ID, role: 'employee' }
          : null,
    ),
    isAdminEmail: vi.fn(async (email: string) => email === 'jefe@canos.test'),
    findUserByEmail: vi.fn(async () => null),
    invite: vi.fn(async () => ({ ok: true as const, value: { id: EMPLOYEE_ID } })),
    createWithPassword: vi.fn(async () => ({ ok: true as const, value: { id: EMPLOYEE_ID } })),
    setEmployeeRole: vi.fn(async () => ({ ok: true as const, value: null })),
    insertStaff: vi.fn(async () => true),
    isStaff: vi.fn(async (id: string) => id === EMPLOYEE_ID),
    setActive: vi.fn(async () => true),
    setBanned: vi.fn(async () => ({ ok: true as const, value: null })),
    deleteUser: vi.fn(async () => ({ ok: true as const, value: null })),
    ...overrides,
  };
}

function call(
  backend: StaffBackend,
  body: unknown,
  { token = 'admin', origin = ORIGIN, method = 'POST' } = {},
) {
  const headers = new Headers({ Origin: origin, 'Content-Type': 'application/json' });
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return handle(
    new Request('https://proyecto.supabase.co/functions/v1/panel-accesos', {
      method,
      headers,
      body: method === 'POST' ? JSON.stringify(body) : undefined,
    }),
    { backend: () => backend, newPassword: () => PASSWORD },
  );
}

const create = (mode: 'invitacion' | 'temporal', extra: Record<string, unknown> = {}) => ({
  action: 'crear',
  email: 'Ana@Canos.test ',
  displayName: ' Ana ',
  mode,
  ...extra,
});

describe('panel-accesos: quién puede llamarla', () => {
  it('sin token responde 401 y no toca nada', async () => {
    const backend = fakeBackend();
    const response = await call(backend, create('temporal'), { token: '' });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'no_autenticado' });
    expect(backend.createWithPassword).not.toHaveBeenCalled();
  });

  it('un token inválido responde 401', async () => {
    expect((await call(fakeBackend(), create('temporal'), { token: 'falso' })).status).toBe(401);
  });

  it('un empleado no puede crear empleados (403)', async () => {
    const backend = fakeBackend();
    const response = await call(backend, create('temporal'), { token: 'empleado' });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'solo_administrador' });
    expect(backend.createWithPassword).not.toHaveBeenCalled();
    expect(backend.invite).not.toHaveBeenCalled();
  });

  it('un empleado no puede desactivar ni retirar a nadie (403)', async () => {
    const backend = fakeBackend();
    for (const action of ['desactivar', 'reactivar', 'retirar']) {
      const response = await call(backend, { action, userId: EMPLOYEE_ID }, { token: 'empleado' });
      expect(response.status).toBe(403);
    }
    expect(backend.deleteUser).not.toHaveBeenCalled();
    expect(backend.setActive).not.toHaveBeenCalled();
  });

  it('si falta la clave secreta responde 500 sin romperse', async () => {
    const response = await handle(
      new Request('https://x/functions/v1/panel-accesos', {
        method: 'POST',
        headers: { Origin: ORIGIN },
      }),
      {
        backend: () => {
          throw new Error('sin clave');
        },
        newPassword: () => PASSWORD,
      },
    );
    expect(response.status).toBe(500);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  });

  it('responde el preflight de CORS solo para los orígenes del panel', async () => {
    const ok = await call(fakeBackend(), null, { method: 'OPTIONS' });
    expect(ok.status).toBe(204);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    const other = await call(fakeBackend(), null, {
      method: 'OPTIONS',
      origin: 'https://otro.test',
    });
    expect(other.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('rechaza datos inválidos (400)', async () => {
    const backend = fakeBackend();
    for (const body of [
      create('temporal', { email: 'no-es-correo' }),
      create('temporal', { displayName: '  ' }),
      create('temporal', { displayName: 'x'.repeat(81) }),
      create('temporal', { mode: 'otro' }),
      { action: 'retirar', userId: 'no-uuid' },
      { action: 'borrar-todo' },
    ]) {
      expect((await call(backend, body)).status).toBe(400);
    }
  });
});

describe('panel-accesos: alta con contraseña temporal', () => {
  it('crea la cuenta confirmada con rol employee y devuelve la contraseña una sola vez', async () => {
    const backend = fakeBackend();
    const response = await call(backend, create('temporal'));
    expect(response.status).toBe(201);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      userId: EMPLOYEE_ID,
      mode: 'temporal',
      temporaryPassword: PASSWORD,
    });
    expect(backend.createWithPassword).toHaveBeenCalledWith('ana@canos.test', PASSWORD, 'Ana');
    expect(backend.insertStaff).toHaveBeenCalledWith({
      userId: EMPLOYEE_ID,
      displayName: 'Ana',
      mustChangePassword: true,
      createdBy: ADMIN_ID,
    });
    expect(backend.invite).not.toHaveBeenCalled();
  });

  it('si no se puede guardar el empleado, borra la cuenta recién creada', async () => {
    const backend = fakeBackend({ insertStaff: vi.fn(async () => false) });
    expect((await call(backend, create('temporal'))).status).toBe(500);
    expect(backend.deleteUser).toHaveBeenCalledWith(EMPLOYEE_ID);
  });
});

describe('panel-accesos: alta por invitación', () => {
  it('invita con regreso a /admin/definir-clave del mismo sitio, pone el rol y no devuelve contraseña', async () => {
    const backend = fakeBackend();
    const response = await call(backend, create('invitacion'), { origin: 'http://localhost:4173' });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ userId: EMPLOYEE_ID, mode: 'invitacion' });
    expect(backend.invite).toHaveBeenCalledWith(
      'ana@canos.test',
      'Ana',
      'http://localhost:4173/admin/definir-clave',
    );
    expect(backend.setEmployeeRole).toHaveBeenCalledWith(EMPLOYEE_ID);
    expect(backend.insertStaff).toHaveBeenCalledWith(
      expect.objectContaining({ mustChangePassword: false }),
    );
  });

  it('desde un origen desconocido la invitación vuelve al dominio', async () => {
    const backend = fakeBackend();
    await call(backend, create('invitacion'), { origin: 'https://otro.test' });
    expect(backend.invite).toHaveBeenCalledWith(
      'ana@canos.test',
      'Ana',
      'https://motorepuestoscanos.com/admin/definir-clave',
    );
  });

  it('límite de envío de Supabase: 429 «limite_correo» y no deja la cuenta a medias', async () => {
    const backend = fakeBackend({
      invite: vi.fn(async () => ({
        ok: false as const,
        failure: { status: 429, code: 'over_email_send_rate_limit', message: 'rate limit' },
      })),
      findUserByEmail: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: EMPLOYEE_ID }),
    });
    const response = await call(backend, create('invitacion'));
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: 'limite_correo' });
    expect(backend.deleteUser).toHaveBeenCalledWith(EMPLOYEE_ID);
    expect(backend.insertStaff).not.toHaveBeenCalled();
  });

  it('falla del servidor de correo (por ejemplo, cuota diaria de Resend): «correo_no_enviado»', async () => {
    const backend = fakeBackend({
      invite: vi.fn(async () => ({
        ok: false as const,
        failure: { status: 500, code: 'unexpected_failure', message: 'Error sending invite email' },
      })),
    });
    const response = await call(backend, create('invitacion'));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'correo_no_enviado' });
  });

  it('si otra alta con el mismo correo ganó la carrera, no borra esa cuenta', async () => {
    const backend = fakeBackend({
      invite: vi.fn(async () => ({
        ok: false as const,
        failure: { status: 422, code: 'email_exists', message: 'exists' },
      })),
    });
    expect((await call(backend, create('invitacion'))).status).toBe(409);
    expect(backend.deleteUser).not.toHaveBeenCalled();
  });
});

describe('panel-accesos: correos que no se aceptan', () => {
  it('un correo de administrador nunca se crea como empleado', async () => {
    const backend = fakeBackend();
    const response = await call(backend, create('temporal', { email: 'jefe@canos.test' }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'correo_de_administrador' });
    expect(backend.createWithPassword).not.toHaveBeenCalled();
  });

  it('un correo que ya tiene cuenta: 409 «correo_existente»', async () => {
    const backend = fakeBackend({ findUserByEmail: vi.fn(async () => ({ id: 'otro' })) });
    const response = await call(backend, create('invitacion'));
    expect(await response.json()).toEqual({ error: 'correo_existente' });
    expect(backend.invite).not.toHaveBeenCalled();
    expect(backend.deleteUser).not.toHaveBeenCalled();
  });
});

describe('panel-accesos: desactivar, reactivar y retirar', () => {
  it('desactivar: baja la bandera y bloquea la cuenta en Auth', async () => {
    const backend = fakeBackend();
    const response = await call(backend, { action: 'desactivar', userId: EMPLOYEE_ID });
    expect(response.status).toBe(200);
    expect(backend.setActive).toHaveBeenCalledWith(EMPLOYEE_ID, false);
    expect(backend.setBanned).toHaveBeenCalledWith(EMPLOYEE_ID, true);
  });

  it('reactivar: sube la bandera y desbloquea', async () => {
    const backend = fakeBackend();
    await call(backend, { action: 'reactivar', userId: EMPLOYEE_ID });
    expect(backend.setActive).toHaveBeenCalledWith(EMPLOYEE_ID, true);
    expect(backend.setBanned).toHaveBeenCalledWith(EMPLOYEE_ID, false);
  });

  it('retirar borra la cuenta', async () => {
    const backend = fakeBackend();
    expect((await call(backend, { action: 'retirar', userId: EMPLOYEE_ID })).status).toBe(200);
    expect(backend.deleteUser).toHaveBeenCalledWith(EMPLOYEE_ID);
  });

  it('nunca actúa sobre una cuenta que no es de empleado (por ejemplo, un administrador)', async () => {
    const backend = fakeBackend();
    for (const action of ['desactivar', 'reactivar', 'retirar']) {
      const response = await call(backend, { action, userId: ADMIN_ID });
      expect(response.status).toBe(404);
    }
    expect(backend.deleteUser).not.toHaveBeenCalled();
    expect(backend.setBanned).not.toHaveBeenCalled();
  });
});

describe('panel-accesos: piezas', () => {
  it('emailFailure reconoce el límite y la falla del correo', () => {
    expect(emailFailure({ status: 429, code: null, message: '' })).toBe('limite_correo');
    expect(emailFailure({ status: 400, code: 'over_email_send_rate_limit', message: '' })).toBe(
      'limite_correo',
    );
    expect(emailFailure({ status: 500, code: null, message: 'Error sending invite email' })).toBe(
      'correo_no_enviado',
    );
    expect(emailFailure({ status: 422, code: 'weak_password', message: 'weak' })).toBeNull();
  });

  it('la contraseña temporal tiene 16 caracteres del alfabeto sin ambiguos', () => {
    const password = generatePassword((bytes) => crypto.getRandomValues(bytes));
    expect(password).toHaveLength(16);
    expect([...password].every((c) => PASSWORD_ALPHABET.includes(c))).toBe(true);
    expect(PASSWORD_ALPHABET).not.toMatch(/[0O1lI]/);
  });

  it('descarta los bytes que darían sesgo', () => {
    let call = 0;
    // Primero bytes altos (se descartan), luego ceros: todo «A»
    const password = generatePassword((bytes) => bytes.fill(call++ === 0 ? 255 : 0));
    expect(password).toBe('A'.repeat(16));
  });
});
