/*
 * Raíces de las claves de caché (TanStack Query) y su política (requerimientos v2.13). Viven en
 * shared para que la app, el panel y el acceso las usen sin depender de los módulos entre sí.
 */
export const queryRoots = {
  catalog: 'catalog',
  productDetail: 'product-detail',
  adminProducts: 'admin-products',
  /** Módulos activos del empleado con sesión (roles del panel, v2.14). */
  panelAccess: 'panel-access',
  /** Empleados y sus módulos («Accesos», solo administrador). */
  adminStaff: 'admin-staff',
} as const;

/**
 * Consultas públicas: se guardan en el navegador del visitante entre recargas. Ninguna pide
 * existencias (las columnas públicas no las incluyen). Las del panel nunca se guardan.
 */
export const PUBLIC_QUERY_ROOTS: readonly string[] = [queryRoots.catalog, queryRoots.productDetail];

export const isPublicQueryKey = (queryKey: readonly unknown[]): boolean =>
  PUBLIC_QUERY_ROOTS.includes(String(queryKey[0]));

const MINUTE = 60_000;
/** Datos del catálogo y la ficha: frescos 15 minutos (v2.13). */
export const PUBLIC_STALE_TIME = 15 * MINUTE;
/** Árbol de categorías: 30 minutos (cambia muy poco). */
export const CATEGORIES_STALE_TIME = 30 * MINUTE;
/** Panel: 15 minutos en memoria; se refresca al guardar, publicar u ocultar. */
export const ADMIN_STALE_TIME = 15 * MINUTE;
/** Lo guardado en el navegador se descarta pasados 30 minutos. */
export const PERSISTED_MAX_AGE = 30 * MINUTE;
/** Clave en localStorage de la caché pública (versionada). */
export const PUBLIC_CACHE_STORAGE_KEY = 'canos-query-public-v1';
