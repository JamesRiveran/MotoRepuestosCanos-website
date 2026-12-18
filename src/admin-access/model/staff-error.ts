/** Códigos que devuelve la Edge Function panel-accesos (y «red» si no hubo respuesta). */
export const STAFF_ERROR_CODES = [
  'no_autenticado',
  'solo_administrador',
  'datos_invalidos',
  'correo_existente',
  'correo_de_administrador',
  'limite_correo',
  'correo_no_enviado',
  'no_encontrado',
  'red',
  'error',
] as const;

export type StaffErrorCode = (typeof STAFF_ERROR_CODES)[number];

export class StaffRequestError extends Error {
  readonly code: StaffErrorCode;

  constructor(code: StaffErrorCode) {
    super(code);
    this.name = 'StaffRequestError';
    this.code = code;
  }
}

export const toStaffErrorCode = (value: unknown): StaffErrorCode =>
  (STAFF_ERROR_CODES as readonly unknown[]).includes(value) ? (value as StaffErrorCode) : 'error';

/** ¿El fallo fue del correo? Entonces se sugiere la contraseña temporal. */
export const suggestsTemporary = (error: unknown) =>
  error instanceof StaffRequestError &&
  (error.code === 'limite_correo' || error.code === 'correo_no_enviado');
