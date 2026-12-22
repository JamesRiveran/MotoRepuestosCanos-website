/**
 * Indicación de IVA de un producto (requerimientos v2.21). Solo compara la tarifa con 0: el sitio
 * nunca calcula IVA; el precio final ya viene calculado de la base (`products.price`).
 * Al cliente nunca se le dice que un producto es exento: los exentos no llevan ninguna nota.
 */
export const TAX_TEXTS = {
  included: 'IVA incluido',
} as const;

/** Tarifa 0 = exento de IVA. */
export const isTaxExempt = (taxRate: number) => taxRate === 0;

/** Nota de IVA que ve el cliente: «IVA incluido», o `null` en los exentos (v2.21: sin nota). */
export const customerTaxNote = (taxRate: number): string | null =>
  isTaxExempt(taxRate) ? null : TAX_TEXTS.included;
