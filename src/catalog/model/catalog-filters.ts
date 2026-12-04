import { routes } from '@/shared/config';
import { DEFAULT_SORT, isSortOption, type SortOption } from './sort-options';

/**
 * Estado de búsqueda del catálogo. Vive en la URL para poder compartirla y volver atrás:
 * ?q=&cat=&orden=&talla=&color=&marca=&pagina=  (talla, color y marca pueden repetirse).
 */
export type CatalogFilters = {
  q: string;
  /** Slug de la sección, categoría o subcategoría; vacío = todos los productos. */
  cat: string;
  sort: SortOption;
  sizes: string[];
  colors: string[];
  /** Marca o modelo (etiquetas, RF-47). */
  tags: string[];
  page: number;
};

export const EMPTY_FILTERS: CatalogFilters = {
  q: '',
  cat: '',
  sort: DEFAULT_SORT,
  sizes: [],
  colors: [],
  tags: [],
  page: 1,
};

const KEYS = {
  q: 'q',
  cat: 'cat',
  sort: 'orden',
  sizes: 'talla',
  colors: 'color',
  tags: 'marca',
  page: 'pagina',
} as const;

function uniqueValues(values: string[]): string[] {
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))];
}

export function parseFilters(params: URLSearchParams): CatalogFilters {
  const sort = params.get(KEYS.sort);
  const page = Number.parseInt(params.get(KEYS.page) ?? '', 10);
  return {
    q: (params.get(KEYS.q) ?? '').trim(),
    cat: (params.get(KEYS.cat) ?? '').trim(),
    sort: isSortOption(sort) ? sort : DEFAULT_SORT,
    sizes: uniqueValues(params.getAll(KEYS.sizes)),
    colors: uniqueValues(params.getAll(KEYS.colors)),
    tags: uniqueValues(params.getAll(KEYS.tags)),
    page: Number.isFinite(page) && page > 1 ? page : 1,
  };
}

/** Solo escribe en la URL lo que difiere de los valores por defecto. */
export function filtersToSearchParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set(KEYS.q, filters.q.trim());
  if (filters.cat) params.set(KEYS.cat, filters.cat);
  if (filters.sort !== DEFAULT_SORT) params.set(KEYS.sort, filters.sort);
  filters.sizes.forEach((v) => params.append(KEYS.sizes, v));
  filters.colors.forEach((v) => params.append(KEYS.colors, v));
  filters.tags.forEach((v) => params.append(KEYS.tags, v));
  if (filters.page > 1) params.set(KEYS.page, String(filters.page));
  return params;
}

/** Cualquier cambio de filtro vuelve a la primera página. */
export function updateFilters(
  filters: CatalogFilters,
  patch: Partial<Omit<CatalogFilters, 'page'>>,
): CatalogFilters {
  return { ...filters, ...patch, page: 1 };
}

/**
 * Cambiar de categoría conserva la búsqueda, el orden y la marca, pero quita talla y color:
 * dependen de la categoría (cascos).
 */
export function withCategory(filters: CatalogFilters, cat: string): CatalogFilters {
  return updateFilters(filters, { cat, sizes: [], colors: [] });
}

export type MultiFilterKey = 'sizes' | 'colors' | 'tags';

export function toggleValue(
  filters: CatalogFilters,
  key: MultiFilterKey,
  value: string,
): CatalogFilters {
  const current = filters[key];
  const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
  return updateFilters(filters, { [key]: next });
}

export function hasActiveFilters(filters: CatalogFilters): boolean {
  return Boolean(
    filters.q ||
    filters.cat ||
    filters.sizes.length ||
    filters.colors.length ||
    filters.tags.length,
  );
}

/** Limpia búsqueda y filtros; conserva el orden elegido. */
export function clearFilters(filters: CatalogFilters): CatalogFilters {
  return { ...EMPTY_FILTERS, sort: filters.sort };
}

/** Consulta de la URL («?q=…» o vacía) para enlazar a una combinación de filtros. */
export function catalogSearch(filters: CatalogFilters): string {
  const search = filtersToSearchParams(filters).toString();
  return search ? `?${search}` : '';
}

/**
 * Talla y color son exclusivos de Cascos (RF-41, RF-47, requerimientos v2.1).
 * Fuera de Cascos se ignoran aunque vengan en la URL (enlace viejo o escrito a mano).
 */
export function applicableFilters(filters: CatalogFilters, withinHelmets: boolean): CatalogFilters {
  if (withinHelmets || (filters.sizes.length === 0 && filters.colors.length === 0)) return filters;
  return { ...filters, sizes: [], colors: [] };
}

/** Enlace a /productos con algunos filtros (p. ej. una categoría o una marca desde la ficha). */
export function catalogHref(partial: Partial<CatalogFilters> = {}): string {
  return `${routes.catalog}${catalogSearch({ ...EMPTY_FILTERS, ...partial })}`;
}
