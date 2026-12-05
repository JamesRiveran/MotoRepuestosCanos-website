/**
 * Cascos: tipo (subcategoría), talla y colores a partir del nombre (requerimientos, sección 21,
 * puntos 6 y 12). Solo se aplica a cascos; los textos llegan ya normalizados (normalizeText).
 * Si el nombre no dice el tipo, el casco queda en la sección Cascos sin subcategoría y va al reporte.
 */

/** Nombres que empiezan con «Casco» (incluye «Casco niño…»). */
export function isHelmetName(text: string): boolean {
  return /^CASCOS?\b/.test(text);
}

/** Visores, intercomunicadores y repuestos de casco que no son un casco («Visor aceite» es del motor). */
export function isHelmetAccessory(text: string): boolean {
  return /\bVISOR\b(?!.*\bACEITE\b)|INTERCOMUNICADOR|PINLOCK/.test(text);
}

/** Orden de prioridad: un casco de niño tipo cross va a «Niños y juveniles». */
const TYPES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bNIN[OA]S?\b|JUVENIL|INFANTIL|\bKIDS?\b/, 'cascos--ninos'],
  [/\bMODULAR(ES)?\b|ABATIBLE/, 'cascos--modulares'],
  [/\bCROSS\b|\bCROOS\b|MOTOCROSS/, 'cascos--cross'],
  [/\bABIERTOS?\b/, 'cascos--abiertos'],
  [/\bPISTER[OA]S?\b|\bINTEGRAL\b/, 'cascos--pisteros'],
];

export const HELMETS_WITHOUT_TYPE = 'cascos';

export function helmetCategory(text: string): string {
  for (const [pattern, slug] of TYPES) if (pattern.test(text)) return slug;
  return HELMETS_WITHOUT_TYPE;
}

const SIZES: Readonly<Record<string, string>> = {
  XXS: 'XXS',
  XS: 'XS',
  S: 'S',
  M: 'M',
  L: 'L',
  XL: 'XL',
  XXL: 'XXL',
  '2XL': 'XXL',
  XXXL: '3XL',
  '3XL': '3XL',
  '4XL': '4XL',
};

const words = (text: string) => text.split(/[^A-Z0-9]+/).filter(Boolean);

/** Talla si el nombre trae exactamente una («L/XL» o dos tallas distintas → null, se revisa a mano). */
export function extractSize(text: string): string | null {
  const found = new Set(words(text).flatMap((w) => (SIZES[w] ? [SIZES[w]] : [])));
  return found.size === 1 ? [...found][0]! : null;
}

const COLORS: Readonly<Record<string, string>> = {
  NEGRO: 'Negro',
  NEGRA: 'Negro',
  BLANCO: 'Blanco',
  BLANCA: 'Blanco',
  ROJO: 'Rojo',
  ROJA: 'Rojo',
  AZUL: 'Azul',
  GRIS: 'Gris',
  AMARILLO: 'Amarillo',
  AMARILLA: 'Amarillo',
  AMARILO: 'Amarillo',
  VERDE: 'Verde',
  NARANJA: 'Naranja',
  NARARNJA: 'Naranja',
  ANARANJADO: 'Naranja',
  ROSADO: 'Rosado',
  ROSADA: 'Rosado',
  ROSA: 'Rosado',
  PINK: 'Rosado',
  FUCSIA: 'Fucsia',
  MORADO: 'Morado',
  MORADA: 'Morado',
  TURQUESA: 'Turquesa',
  CELESTE: 'Celeste',
  PLATEADO: 'Plateado',
  DORADO: 'Dorado',
  CAFE: 'Café',
  VINO: 'Vino',
};

/** Colores en el orden en que aparecen, sin repetir. */
export function extractColors(text: string): string[] {
  return [...new Set(words(text).flatMap((w) => (COLORS[w] ? [COLORS[w]] : [])))];
}
