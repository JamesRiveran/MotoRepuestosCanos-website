import { describe, expect, it } from 'vitest';
import { isViewLocked, toggleModule, validateNewStaff } from './staff';
import { StaffRequestError, suggestsTemporary, toStaffErrorCode } from './staff-error';

describe('toggleModule (D4: todo módulo necesita «Ver productos»)', () => {
  it('activar otro módulo agrega «Ver productos»', () => {
    expect(toggleModule([], 'fotos.editar', true).sort()).toEqual([
      'fotos.editar',
      'productos.ver',
    ]);
  });

  it('«Ver productos» no se quita mientras haya otros', () => {
    expect(toggleModule(['productos.ver', 'fotos.editar'], 'productos.ver', false).sort()).toEqual([
      'fotos.editar',
      'productos.ver',
    ]);
    expect(isViewLocked(['productos.ver', 'fotos.editar'])).toBe(true);
  });

  it('si es el único, se puede quitar', () => {
    expect(toggleModule(['productos.ver'], 'productos.ver', false)).toEqual([]);
    expect(isViewLocked(['productos.ver'])).toBe(false);
  });

  it('quitar otro módulo deja «Ver productos»', () => {
    expect(toggleModule(['productos.ver', 'fotos.editar'], 'fotos.editar', false)).toEqual([
      'productos.ver',
    ]);
  });
});

describe('validateNewStaff', () => {
  it('pide nombre y correo válidos', () => {
    expect(validateNewStaff({ displayName: ' ', email: 'x', mode: 'temporal' })).toEqual({
      displayName: 'Escribe el nombre.',
      email: 'Escribe un correo válido.',
    });
    expect(
      validateNewStaff({ displayName: 'Ana', email: ' ana@ejemplo.com ', mode: 'invitacion' }),
    ).toBeNull();
  });

  it('limita el nombre a 80 caracteres', () => {
    expect(
      validateNewStaff({ displayName: 'a'.repeat(81), email: 'a@b.co', mode: 'temporal' })
        ?.displayName,
    ).toMatch(/80/);
  });
});

describe('errores de la función', () => {
  it('un código desconocido se trata como error general', () => {
    expect(toStaffErrorCode('limite_correo')).toBe('limite_correo');
    expect(toStaffErrorCode('raro')).toBe('error');
    expect(toStaffErrorCode(undefined)).toBe('error');
  });

  it('solo los fallos del correo sugieren la contraseña temporal', () => {
    expect(suggestsTemporary(new StaffRequestError('limite_correo'))).toBe(true);
    expect(suggestsTemporary(new StaffRequestError('correo_no_enviado'))).toBe(true);
    expect(suggestsTemporary(new StaffRequestError('correo_existente'))).toBe(false);
    expect(suggestsTemporary(new Error('x'))).toBe(false);
  });
});
