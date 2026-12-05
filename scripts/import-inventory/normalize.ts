/** Mayúsculas, sin tildes y con espacios simples: base para comparar nombres del inventario. */
export function normalizeText(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase().replace(/\s+/g, ' ').trim();
}

/** Nombre para publicar: el del inventario, sin espacios repetidos ni sobrantes. */
export function cleanName(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
