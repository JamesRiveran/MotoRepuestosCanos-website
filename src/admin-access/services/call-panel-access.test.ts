import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StaffRequestError } from '../model';
import { createStaff, removeStaff, setStaffActive } from './call-panel-access';

const invoke = vi.fn();
vi.mock('@/shared/supabase', () => ({
  getSupabase: () => Promise.resolve({ functions: { invoke } }),
}));

beforeEach(() => invoke.mockReset());

const httpError = (status: number, body: unknown) =>
  new FunctionsHttpError(new Response(JSON.stringify(body), { status }));

describe('panel-accesos', () => {
  it('crea con el modo elegido y devuelve la contraseña temporal', async () => {
    invoke.mockResolvedValue({
      data: { userId: 'u', mode: 'temporal', temporaryPassword: 'x' },
      error: null,
    });
    const result = await createStaff({ email: 'a@b.co', displayName: 'A', mode: 'temporal' });
    expect(invoke).toHaveBeenCalledWith('panel-accesos', {
      body: { action: 'crear', email: 'a@b.co', displayName: 'A', mode: 'temporal' },
    });
    expect(result.temporaryPassword).toBe('x');
  });

  it('desactivar, reactivar y retirar mandan su acción', async () => {
    invoke.mockResolvedValue({ data: { ok: true }, error: null });
    await setStaffActive('u', false);
    await setStaffActive('u', true);
    await removeStaff('u');
    expect(invoke.mock.calls.map(([, { body }]) => body.action)).toEqual([
      'desactivar',
      'reactivar',
      'retirar',
    ]);
  });

  it('un error HTTP se traduce a su código', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError(429, { error: 'limite_correo' }) });
    const error = await createStaff({
      email: 'a@b.co',
      displayName: 'A',
      mode: 'invitacion',
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(StaffRequestError);
    expect((error as StaffRequestError).code).toBe('limite_correo');
  });

  it('una respuesta sin JSON o con código desconocido es un error general', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError(500, 'nada') });
    await expect(removeStaff('u')).rejects.toMatchObject({ code: 'error' });
  });

  it('sin conexión es «red»', async () => {
    invoke.mockResolvedValue({ data: null, error: new FunctionsFetchError('x') });
    await expect(removeStaff('u')).rejects.toMatchObject({ code: 'red' });
  });
});
