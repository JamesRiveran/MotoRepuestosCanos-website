/** Error de autenticación con un código estable para traducirlo a un mensaje. */
export class AuthFailure extends Error {
  readonly code: string;

  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = 'AuthFailure';
    this.code = code;
  }
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos. Inténtalo de nuevo.',
  email_not_confirmed: 'Tu cuenta aún no está confirmada. Abre el enlace del correo de invitación.',
  user_banned: 'Tu acceso está desactivado. Habla con el administrador.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
  over_email_send_rate_limit:
    'Ya enviamos varios correos. Espera unos minutos e inténtalo de nuevo.',
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  weak_password: 'La contraseña es muy débil. Usa una más larga o menos común.',
  otp_expired: 'El enlace venció o ya se usó. Pide uno nuevo.',
  session_missing: 'El enlace venció o ya se usó. Pide uno nuevo.',
  network: 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
};

const FALLBACK = 'Algo salió mal. Inténtalo de nuevo.';

/** Mensaje para mostrar a partir de un error cualquiera. */
export function authErrorMessage(error: unknown): string {
  if (error instanceof AuthFailure) return MESSAGES[error.code] ?? FALLBACK;
  return FALLBACK;
}
