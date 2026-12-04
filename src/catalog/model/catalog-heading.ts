/** Título de la página del catálogo según lo que el cliente está viendo. */
export function catalogHeading(q: string, categoryName: string | undefined): string {
  if (q) return `Resultados para «${q}»`;
  return categoryName ?? 'Todos los productos';
}

/** «1 producto», «1.250 productos». */
export function formatProductCount(total: number): string {
  const digits = String(total).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${digits} ${total === 1 ? 'producto' : 'productos'}`;
}
