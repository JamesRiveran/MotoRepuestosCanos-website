/**
 * Campo para buscar en el filtro «Marca o modelo» (requerimientos v2.16, RF-47). Textos aprobados
 * por el usuario el 20-dic.
 */

/** Etiquetas que se muestran con el campo vacío (las más usadas, como antes de la v2.16). */
export const TAG_FILTER_VISIBLE_COUNT = 30;

/** El campo aparece solo si la sección tiene más etiquetas que esto. */
export const TAG_SEARCH_MIN_OPTIONS = 8;

export const TAG_SEARCH_LABEL = 'Busca una marca o modelo';

/** Minúsculas, sin tildes y con los espacios simplificados: «Yamaha » y «yamahá» se leen igual. */
export function normalizeTagText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function showTagSearch(allTags: readonly string[]): boolean {
  return allTags.length > TAG_SEARCH_MIN_OPTIONS;
}

/**
 * Casillas que se muestran: con el campo vacío, las 30 más usadas; al escribir, todas las de la
 * sección que contienen el texto. `allTags` viene ordenada de la más usada a la menos.
 */
export function tagOptions(allTags: readonly string[], query: string): string[] {
  const needle = normalizeTagText(query);
  if (!needle) return allTags.slice(0, TAG_FILTER_VISIBLE_COUNT);
  return allTags.filter((tag) => normalizeTagText(tag).includes(needle));
}

/** Aviso cuando ninguna etiqueta coincide con lo escrito. */
export function noTagMatchesText(query: string, inSection: boolean): string {
  const where = inSection ? 'en esta sección' : 'en el catálogo';
  return `No encontramos «${query.trim()}» ${where}. Prueba con otra palabra.`;
}
