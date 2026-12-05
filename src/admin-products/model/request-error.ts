/** Error de una operación del panel, con un mensaje honesto para el administrador (RNF-08). */
export class AdminRequestError extends Error {
  readonly code: string | null;

  constructor(action: string, code: string | null | undefined, detail?: string) {
    super(`No se pudo ${action}.${hint(code)}`);
    this.name = 'AdminRequestError';
    this.code = code ?? null;
    if (detail) this.cause = detail;
  }
}

function hint(code: string | null | undefined): string {
  switch (code) {
    case '42501':
      return ' Tu cuenta no tiene permiso de administrador o la sesión venció: vuelve a ingresar.';
    case 'PGRST301':
    case 'PGRST303':
      return ' Tu sesión venció: vuelve a ingresar.';
    case '23514':
      return ' Revisa los datos: hay un valor que la base no acepta.';
    case '23505':
      return ' Ya existe un registro con ese valor.';
    case 'network':
      return ' Revisa tu conexión e inténtalo de nuevo.';
    default:
      return ' Inténtalo de nuevo.';
  }
}

/** Mensaje para mostrar a partir de cualquier error. */
export function adminErrorMessage(error: unknown): string {
  if (error instanceof AdminRequestError) return error.message;
  return 'Algo salió mal. Inténtalo de nuevo.';
}
