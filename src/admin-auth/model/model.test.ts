import { describe, expect, it } from 'vitest';
import {
  AuthFailure,
  authErrorMessage,
  hasAdminRole,
  loginSchema,
  newPasswordSchema,
  resetRequestSchema,
} from '.';

describe('hasAdminRole', () => {
  it('solo acepta role = admin en app_metadata', () => {
    expect(hasAdminRole({ role: 'admin' })).toBe(true);
    expect(hasAdminRole({ role: 'editor' })).toBe(false);
    expect(hasAdminRole({})).toBe(false);
    expect(hasAdminRole(null)).toBe(false);
  });
});

describe('authErrorMessage', () => {
  it('traduce los códigos conocidos', () => {
    expect(authErrorMessage(new AuthFailure('invalid_credentials'))).toBe(
      'Correo o contraseña incorrectos. Inténtalo de nuevo.',
    );
    expect(authErrorMessage(new AuthFailure('otp_expired'))).toMatch(/venció/);
  });

  it('usa un mensaje genérico para lo desconocido', () => {
    expect(authErrorMessage(new AuthFailure('raro'))).toBe('Algo salió mal. Inténtalo de nuevo.');
    expect(authErrorMessage(new Error('x'))).toBe('Algo salió mal. Inténtalo de nuevo.');
  });
});

describe('esquemas', () => {
  it('el ingreso pide correo válido y contraseña', () => {
    expect(loginSchema.safeParse({ email: ' a@b.co ', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'no-es-correo', password: 'x' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
  });

  it('la recuperación pide un correo', () => {
    expect(resetRequestSchema.safeParse({ email: '' }).success).toBe(false);
  });

  it('la contraseña nueva tiene al menos 8 caracteres y debe coincidir', () => {
    expect(newPasswordSchema.safeParse({ password: 'corta', confirm: 'corta' }).success).toBe(
      false,
    );
    const mismatch = newPasswordSchema.safeParse({ password: 'larga-123', confirm: 'otra-1234' });
    expect(mismatch.success).toBe(false);
    expect(mismatch.error?.issues[0]?.path).toEqual(['confirm']);
    expect(
      newPasswordSchema.safeParse({ password: 'larga-123', confirm: 'larga-123' }).success,
    ).toBe(true);
  });
});
