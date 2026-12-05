import { getAuthCallback } from '../services';

/** Enlace de correo con el que se abrió el sitio (invitación, recuperación o error). */
export function useAuthCallback() {
  return getAuthCallback();
}
