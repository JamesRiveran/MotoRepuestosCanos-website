import { updateFilters, type CatalogFilters } from './catalog-filters';

/** Un filtro activo, visible como chip que se puede quitar (RF-47). */
export type ActiveFilter = {
  key: string;
  label: string;
  /** Filtros resultantes al quitar este. */
  without: CatalogFilters;
};

/**
 * Lista de filtros activos en el orden en que se muestran.
 * `categoryName` traduce el slug a su nombre visible; si aún no se conoce, se usa el slug.
 */
export function activeFilters(
  filters: CatalogFilters,
  categoryName: (slug: string) => string | undefined,
): ActiveFilter[] {
  const chips: ActiveFilter[] = [];
  if (filters.q) {
    chips.push({ key: 'q', label: `«${filters.q}»`, without: updateFilters(filters, { q: '' }) });
  }
  if (filters.cat) {
    chips.push({
      key: 'cat',
      label: categoryName(filters.cat) ?? filters.cat,
      without: updateFilters(filters, { cat: '', sizes: [], colors: [] }),
    });
  }
  const multi = [
    ['tags', ''],
    ['sizes', 'Talla '],
    ['colors', ''],
  ] as const;
  for (const [key, prefix] of multi) {
    for (const value of filters[key]) {
      chips.push({
        key: `${key}:${value}`,
        label: `${prefix}${value}`,
        without: updateFilters(filters, { [key]: filters[key].filter((v) => v !== value) }),
      });
    }
  }
  return chips;
}
