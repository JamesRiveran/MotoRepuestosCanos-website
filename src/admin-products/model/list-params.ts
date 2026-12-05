import {
  DEFAULT_LIST_PARAMS,
  type AdminListParams,
  type AdminSort,
  type StockFilter,
  type VisibilityFilter,
} from './admin-product';

const VISIBILITY: readonly VisibilityFilter[] = ['todos', 'publicados', 'ocultos'];
const STOCK: readonly StockFilter[] = ['todos', 'con-stock', 'sin-stock', 'negativo'];
const SORTS: readonly AdminSort[] = [
  'recientes',
  'nombre',
  'precio-asc',
  'precio-desc',
  'stock-asc',
];

const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Lee los filtros del listado desde la URL (valores desconocidos → por defecto). */
export function parseListParams(search: URLSearchParams): AdminListParams {
  const page = Number.parseInt(search.get('pagina') ?? '', 10);
  return {
    q: search.get('q')?.trim() ?? '',
    category: search.get('cat') ?? '',
    visibility: pick(search.get('estado'), VISIBILITY, DEFAULT_LIST_PARAMS.visibility),
    stock: pick(search.get('stock'), STOCK, DEFAULT_LIST_PARAMS.stock),
    sort: pick(search.get('orden'), SORTS, DEFAULT_LIST_PARAMS.sort),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Escribe en la URL solo lo que difiere de los valores por defecto. */
export function toSearchParams(params: AdminListParams): URLSearchParams {
  const out = new URLSearchParams();
  if (params.q) out.set('q', params.q);
  if (params.category) out.set('cat', params.category);
  if (params.visibility !== 'todos') out.set('estado', params.visibility);
  if (params.stock !== 'todos') out.set('stock', params.stock);
  if (params.sort !== 'recientes') out.set('orden', params.sort);
  if (params.page > 1) out.set('pagina', String(params.page));
  return out;
}

/** Hay algún filtro que reduzca el listado (para el mensaje de «sin resultados»). */
export function hasActiveFilters(params: AdminListParams): boolean {
  return (
    params.q !== '' ||
    params.category !== '' ||
    params.visibility !== 'todos' ||
    params.stock !== 'todos'
  );
}
