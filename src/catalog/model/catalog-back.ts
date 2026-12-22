import { routes } from '@/shared/config';
import { catalogHref, EMPTY_FILTERS, type CatalogFilters } from './catalog-filters';
import type { CategoryNode } from './category-tree';

/** Destino de «Volver» del catálogo para quien entró directo (RF-52); `null` = el inicio. */
export type CatalogBackDestination = { name: string; to: string } | null;

const ALL_PRODUCTS = { name: 'Productos', to: routes.catalog };

/** ¿Hay algo distinto del catálogo completo (búsqueda, filtros, orden o página)? */
function narrowsCatalog(filters: CatalogFilters): boolean {
  return (
    filters.q !== '' ||
    filters.cat !== '' ||
    filters.sizes.length > 0 ||
    filters.colors.length > 0 ||
    filters.tags.length > 0 ||
    filters.sort !== EMPTY_FILTERS.sort ||
    filters.page > 1
  );
}

/**
 * Sube un nivel: subcategoría → su categoría → su sección → Productos → inicio. Los demás filtros
 * no se quitan de a uno: se sube al nivel superior sin ellos. Mientras el árbol carga (`path`
 * vacío con categoría), va a Productos.
 */
export function catalogBackDestination(
  filters: CatalogFilters,
  path: readonly CategoryNode[],
): CatalogBackDestination {
  const parent = path.at(-2);
  if (parent) return { name: parent.name, to: catalogHref({ cat: parent.slug }) };
  return narrowsCatalog(filters) ? ALL_PRODUCTS : null;
}
