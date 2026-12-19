/** Producto tal como lo ve el panel. */
export type AdminProduct = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  /** Precio final (lo calcula la base: round(basePrice × (1 + taxRate / 100))). */
  price: number;
  /** Precio sin IVA en colones, hasta 4 decimales (v2.15). */
  basePrice: number;
  /** Tarifa de IVA en %, de 0 a 100 (0 = exento). */
  taxRate: number;
  /** null si quien mira no tiene «Ver existencias» (la base no lo entrega). */
  stock: number | null;
  isActive: boolean;
  imagePath: string | null;
  size: string | null;
  colors: string[];
  updatedAt: string;
  /** Categorías asignadas (id, slug y nombre). */
  categories: { id: string; slug: string; name: string }[];
  tags: string[];
};

export type VisibilityFilter = 'todos' | 'publicados' | 'ocultos';
export type StockFilter = 'todos' | 'con-stock' | 'sin-stock' | 'negativo';
export type AdminSort = 'recientes' | 'nombre' | 'precio-asc' | 'precio-desc' | 'stock-asc';

export type AdminListParams = {
  q: string;
  /** Slug de la categoría (incluye sus subcategorías). Vacío: todas. */
  category: string;
  visibility: VisibilityFilter;
  stock: StockFilter;
  sort: AdminSort;
  page: number;
};

export const ADMIN_PAGE_SIZE = 25;

export const DEFAULT_LIST_PARAMS: AdminListParams = {
  q: '',
  category: '',
  visibility: 'todos',
  stock: 'todos',
  sort: 'recientes',
  page: 1,
};

export type AdminCounters = {
  total: number;
  published: number;
  hidden: number;
  withoutPhoto: number;
  negativeStock: number;
};
