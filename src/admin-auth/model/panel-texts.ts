/*
 * Textos nuevos del panel para los roles (requerimientos v2.14). Juntos para revisarlos y aprobarlos
 * de una vez; las pantallas los toman de aquí.
 */
export const PANEL_TEXTS = {
  noSections: {
    title: 'Todavía no tienes secciones activas',
    description: 'Pídele al administrador que te las active.',
  },
  deactivated: {
    title: 'Tu acceso está desactivado',
    description: 'Habla con el administrador.',
  },
  noAccess: {
    title: 'No tienes acceso a esta sección',
    description: 'Si la necesitas, pídele al administrador que te la active.',
    back: 'Ir al inicio del panel',
  },
  loadError: {
    title: 'No pudimos cargar tus accesos',
    description: 'Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
  },
  forcedPassword: {
    title: 'Cambia tu contraseña temporal',
    lead: 'Por seguridad, elige tu propia contraseña antes de entrar al panel.',
  },
} as const;
