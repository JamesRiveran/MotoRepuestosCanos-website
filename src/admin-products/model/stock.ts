export type StockLevel = 'positive' | 'zero' | 'negative';

/** Nivel de existencias, solo para el panel (el cliente nunca lo ve, v2.4). */
export function stockLevel(stock: number): StockLevel {
  if (stock < 0) return 'negative';
  if (stock === 0) return 'zero';
  return 'positive';
}

const stockFormatter = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 3 });

/** Existencias con coma decimal y hasta 3 decimales: «12», «1,5», «-2». */
export function formatStock(stock: number): string {
  return stockFormatter.format(stock);
}
