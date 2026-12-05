/** Id para un producto nuevo o una foto nueva (lo genera el navegador). */
export function newId(): string {
  return crypto.randomUUID();
}
