/** Cantidad máxima por línea, para evitar números absurdos al escribir (aprobado por el usuario). */
export const MAX_QUANTITY = 999;

/** RN-06: entero positivo, hasta MAX_QUANTITY. */
export function isValidQuantity(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_QUANTITY;
}

/** Ajusta una cantidad entera positiva al máximo. Devuelve null si no es un entero ≥ 1. */
export function clampQuantity(value: number): number | null {
  if (!Number.isInteger(value) || value < 1) return null;
  return Math.min(value, MAX_QUANTITY);
}

/** Lee lo que el cliente escribió en el campo de cantidad. Solo dígitos; si no, null. */
export function parseQuantityInput(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return clampQuantity(Number(trimmed));
}
