/**
 * Datos del enlace de un correo de autenticación (invitación o recuperación de contraseña).
 * Supabase los deja en la URL y el cliente los borra al iniciar sesión, así que se leen
 * antes de crear el cliente (este módulo se importa primero en `client.ts`).
 */
export type AuthCallback = {
  /** invite, recovery, signup, magiclink…; null si el enlace no lo indica. */
  type: string | null;
  /** Código de error del enlace (p. ej. otp_expired); null si no hubo error. */
  error: string | null;
};

export function readAuthCallback(url: { hash: string; search: string }): AuthCallback | null {
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const search = new URLSearchParams(url.search);
  const pick = (key: string) => hash.get(key) ?? search.get(key);

  const error = pick('error_code') ?? pick('error');
  const hasSession = hash.has('access_token');
  if (!hasSession && !error) return null;
  return { type: pick('type'), error };
}

/** Enlace con el que se abrió el sitio, si se abrió desde un correo de autenticación. */
export const initialAuthCallback: AuthCallback | null =
  typeof window === 'undefined' ? null : readAuthCallback(window.location);
