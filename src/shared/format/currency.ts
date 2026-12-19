const colonesFormatter = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formatea un monto en colones: ₡2.475.
 * El precio ya es final (lo calcula la base con la tarifa de cada producto); aquí no se calcula IVA.
 */
export function formatColones(amount: number): string {
  // Intl usa espacio de no separación y el separador de miles de la configuración regional;
  // se normaliza a «₡2.475» para que sea idéntico en todos los navegadores.
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}₡${digits}`;
}

/** Versión de Intl, útil para lectores de pantalla o contextos que requieran la forma regional. */
export function formatColonesIntl(amount: number): string {
  return colonesFormatter.format(amount);
}
