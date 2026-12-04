/** Órdenes disponibles en el catálogo (RF-07, RF-08, RF-09). El valor es el que se ve en la URL. */
export type SortOption = 'recientes' | 'precio-asc' | 'precio-desc' | 'nombre';

export const DEFAULT_SORT: SortOption = 'recientes';

export const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
  { value: 'nombre', label: 'Nombre (A–Z)' },
];

export type SortColumn = 'created_at' | 'price' | 'name';

/** Columna y dirección para la consulta. */
export function sortToOrder(sort: SortOption): { column: SortColumn; ascending: boolean } {
  switch (sort) {
    case 'precio-asc':
      return { column: 'price', ascending: true };
    case 'precio-desc':
      return { column: 'price', ascending: false };
    case 'nombre':
      return { column: 'name', ascending: true };
    default:
      return { column: 'created_at', ascending: false };
  }
}

export function isSortOption(value: string | null): value is SortOption {
  return SORT_OPTIONS.some((option) => option.value === value);
}
