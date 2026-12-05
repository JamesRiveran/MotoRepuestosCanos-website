import { initialAuthCallback, type AuthCallback } from '@/shared/supabase';

/** Enlace de correo (invitación o recuperación) con el que se abrió el sitio, si lo hubo. */
export function getAuthCallback(): AuthCallback | null {
  return initialAuthCallback;
}
