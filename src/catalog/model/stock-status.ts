/**
 * Estado de existencias que el público puede ver (RF-32, RN-14).
 * Es informativo: nunca oculta ni publica un producto; eso lo decide solo el administrador.
 */
export type StockStatus = 'disponible' | 'agotado' | 'posible_agotado';

const KNOWN: readonly StockStatus[] = ['disponible', 'agotado', 'posible_agotado'];

/** Convierte el valor de la base en un estado conocido. Un valor desconocido no muestra advertencia. */
export function parseStockStatus(value: string | null | undefined): StockStatus {
  return KNOWN.includes(value as StockStatus) ? (value as StockStatus) : 'disponible';
}

/** Advertencia para el cliente, o null si no hace falta. No revela la cantidad exacta. */
export function stockWarning(status: StockStatus): string | null {
  switch (status) {
    case 'agotado':
      return 'Sin existencias, consulte disponibilidad';
    case 'posible_agotado':
      return 'Podría estar agotado';
    default:
      return null;
  }
}
