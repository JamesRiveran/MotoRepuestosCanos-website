/** Productos por página en el catálogo. */
export const PAGE_SIZE = 24;

/** Rango inclusivo de filas para una página (empieza en 1), como lo pide PostgREST. */
export function pageRange(page: number, pageSize = PAGE_SIZE): { from: number; to: number } {
  const safePage = Math.max(1, Math.floor(page));
  const from = (safePage - 1) * pageSize;
  return { from, to: from + pageSize - 1 };
}

/** Cantidad de páginas para un total; al menos 1. */
export function totalPages(total: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
