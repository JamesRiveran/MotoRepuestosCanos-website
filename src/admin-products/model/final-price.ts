/**
 * Vista previa del precio final en el formulario del panel (requerimientos v2.15, decisión A del
 * 18-dic). Es la **única** excepción a la regla de que el navegador no calcula IVA: lo que se guarda
 * y lo que ve el cliente siempre lo calcula la base (columna generada `products.price`). Esta función
 * repite la misma fórmula, round(precio sin IVA × (1 + tarifa / 100)) a colones enteros con los .5
 * hacia arriba, con aritmética exacta (BigInt): en coma flotante 50 × 1,13 da 56,4999… y redondearía
 * a ₡56 en vez de ₡57. La lista de casos `FINAL_PRICE_CASES` se comprueba aquí y en PGlite contra la
 * base, para que las dos den siempre lo mismo.
 */

/** Decimales del precio sin IVA (como el Excel del inventario y la columna base_price). */
export const BASE_PRICE_DECIMALS = 4;
/** Decimales de la tarifa de IVA (columna tax_rate). */
export const TAX_RATE_DECIMALS = 2;
export const DEFAULT_TAX_RATE = 13;
export const MAX_TAX_RATE = 100;

const BASE_SCALE = 10_000n; // 10^BASE_PRICE_DECIMALS
const RATE_SCALE = 100n; // 10^TAX_RATE_DECIMALS
const HUNDRED_PERCENT = 100n * RATE_SCALE;
const DIVISOR = BASE_SCALE * HUNDRED_PERCENT;

/** Tarifa en el listado del panel: «13 %», «0,5 %» o «Exento». */
export function formatTaxRate(taxRate: number): string {
  return taxRate === 0 ? 'Exento' : `${String(taxRate).replace('.', ',')}\u00a0%`;
}

/** Precio final en colones enteros, o null si los datos no son válidos (negativos o tarifa > 100). */
export function finalPrice(basePrice: number, taxRate: number): number | null {
  if (!Number.isFinite(basePrice) || !Number.isFinite(taxRate)) return null;
  if (basePrice < 0 || taxRate < 0 || taxRate > MAX_TAX_RATE) return null;
  const base = BigInt(Math.round(basePrice * Number(BASE_SCALE)));
  const rate = BigInt(Math.round(taxRate * Number(RATE_SCALE)));
  return Number((base * (HUNDRED_PERCENT + rate) + DIVISOR / 2n) / DIVISOR);
}
