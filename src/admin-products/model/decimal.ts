/**
 * Lee un número escrito por el administrador: coma o punto decimal, sin separador de miles.
 * «2475» → 2475 · «1,5» → 1.5 · «-2» → -2. Devuelve null si no es un número válido.
 */
export function parseDecimal(text: string, maxDecimals: number): number | null {
  const normalized = text.trim().replace(',', '.');
  const pattern = new RegExp(`^-?\\d+(\\.\\d{1,${maxDecimals}})?$`);
  if (!pattern.test(normalized)) return null;
  return Number(normalized);
}
