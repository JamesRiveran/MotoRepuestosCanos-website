/*
 * Roles del panel (requerimientos v2.14). El administrador puede todo y es el único que ve
 * «Accesos». Un empleado ve solo los módulos que el administrador le activa. Esto decide qué se
 * muestra: la seguridad está en la base (has_permission) y en el Worker de las fotos.
 */

/** Módulos que el administrador activa a un empleado (mismo orden que el enum de la base). */
export const PANEL_MODULES = [
  'productos.ver',
  'existencias.ver',
  'productos.editar',
  'fotos.editar',
  'productos.publicar',
  'productos.eliminar',
] as const;

export type PanelModule = (typeof PANEL_MODULES)[number];

/** Secciones del panel: los módulos y «Accesos» (solo administrador). */
export type PanelSection = PanelModule | 'accesos';

export type PanelRole = 'admin' | 'employee';

/** Nombre y explicación de cada módulo, para «Accesos». */
export const MODULE_INFO: Record<PanelModule, { label: string; description: string }> = {
  'productos.ver': {
    label: 'Ver productos',
    description: 'Listado, búsqueda, filtros y ficha de cada producto en el panel.',
  },
  'existencias.ver': {
    label: 'Ver existencias (stock)',
    description: 'Ver y cambiar el stock, con sus filtros y totales.',
  },
  'productos.editar': {
    label: 'Crear y editar productos',
    description: 'Datos, precio, categorías y etiquetas.',
  },
  'fotos.editar': {
    label: 'Subir y editar fotos',
    description: 'Subir, reemplazar y quitar fotos, con encuadre y «Quita el fondo».',
  },
  'productos.publicar': {
    label: 'Publicar y ocultar',
    description: 'Decidir qué productos aparecen en el catálogo.',
  },
  'productos.eliminar': { label: 'Eliminar productos', description: 'Borrar productos.' },
};

/** Lo que puede hacer quien tiene sesión en el panel. */
export type PanelAccess = {
  role: PanelRole;
  /** Módulos activos; el administrador los tiene todos. */
  modules: ReadonlySet<PanelModule>;
};

export const ADMIN_ACCESS: PanelAccess = { role: 'admin', modules: new Set(PANEL_MODULES) };

/** Ficha del empleado con sesión, tal como la guarda la base. */
export type StaffProfile = {
  displayName: string;
  active: boolean;
  mustChangePassword: boolean;
  modules: PanelModule[];
};

export const isPanelModule = (value: unknown): value is PanelModule =>
  (PANEL_MODULES as readonly unknown[]).includes(value);

/** ¿Puede abrir esta sección? «Accesos», solo el administrador. */
export function canOpen(access: PanelAccess, section: PanelSection): boolean {
  if (section === 'accesos') return access.role === 'admin';
  return access.modules.has(section);
}

/** El rol vive en `app_metadata`, que el usuario no puede modificar (lo asigna el servidor). */
export function panelRole(
  appMetadata: Record<string, unknown> | null | undefined,
): PanelRole | null {
  const role = appMetadata?.role;
  return role === 'admin' || role === 'employee' ? role : null;
}
