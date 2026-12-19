/**
 * Casos del precio final que deben dar lo mismo en el panel (`finalPrice`) y en la base (columna
 * generada `products.price`). Los usan `final-price.test.ts` y `supabase/tests/tax-rate.test.ts`.
 * Sin importaciones: la prueba de PGlite lo lee tal cual.
 */
export type FinalPriceCase = { base: number; rate: number; final: number; note: string };

export const FINAL_PRICE_CASES: readonly FinalPriceCase[] = [
  { base: 2212.3894, rate: 13, final: 2500, note: 'precio de hoy convertido (₡2.500 / 1,13)' },
  { base: 15907.0796, rate: 13, final: 17975, note: 'precio de venta 1 del Excel' },
  { base: 840.708, rate: 13, final: 950, note: 'precio de venta 1 del Excel' },
  { base: 17.6991, rate: 13, final: 20, note: 'el precio más bajo del inventario' },
  { base: 1526548.6726, rate: 13, final: 1725000, note: 'el precio más alto del inventario' },
  { base: 50, rate: 13, final: 57, note: '56,5 exacto: los .5 suben (en coma flotante da 56)' },
  { base: 150, rate: 13, final: 170, note: '169,5 exacto (en coma flotante da 169)' },
  { base: 1000, rate: 10, final: 1100, note: 'tarifa 10' },
  { base: 5, rate: 10, final: 6, note: '5,5 exacto con tarifa 10' },
  { base: 12.5, rate: 4, final: 13, note: 'tarifa 4' },
  { base: 1999.9999, rate: 1, final: 2020, note: 'tarifa 1 con 4 decimales' },
  { base: 100, rate: 0.5, final: 101, note: 'tarifa con decimales (100,5)' },
  { base: 1000, rate: 0, final: 1000, note: 'exento' },
  { base: 1000.5, rate: 0, final: 1001, note: 'exento con decimales: los .5 suben' },
  { base: 1000.4999, rate: 0, final: 1000, note: 'exento justo debajo de .5' },
  { base: 0.25, rate: 100, final: 1, note: 'tarifa 100 (0,5 sube a 1)' },
  { base: 0.4, rate: 0, final: 0, note: 'precio final ₡0: la base lo rechaza' },
];
