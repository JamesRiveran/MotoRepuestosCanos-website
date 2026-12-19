/**
 * Indicación de IVA de un producto (requerimientos v2.15). Solo compara la tarifa con 0: el sitio
 * nunca calcula IVA; el precio final ya viene calculado de la base (`products.price`).
 */
export const TAX_TEXTS = {
  included: 'IVA incluido',
  exempt: 'Exento de IVA',
} as const;

/** Tarifa 0 = exento de IVA. */
export const isTaxExempt = (taxRate: number) => taxRate === 0;

/** «IVA incluido» o «Exento de IVA». */
export const taxLabel = (taxRate: number) =>
  isTaxExempt(taxRate) ? TAX_TEXTS.exempt : TAX_TEXTS.included;
