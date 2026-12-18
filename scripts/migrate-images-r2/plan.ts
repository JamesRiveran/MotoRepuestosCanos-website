/**
 * Reglas puras de la migración de fotos a R2 (18-dic): qué se copia, con qué nombre y cómo se
 * comprueba. Las rutas no cambian: products/{id}/{uuid}.{ext} y su miniatura {uuid}-400.{ext}.
 */

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
/** La misma regla del Worker (worker/photos.ts): solo estas rutas se pueden borrar después. */
export const PHOTO_PATH_RE = new RegExp(`^products/${UUID}/${UUID}\\.(webp|png|jpg)$`, 'i');

export const IMAGE_CACHE_CONTROL = 'public, max-age=31536000, immutable';
export const THUMBNAIL_WIDTH = 400;

const CONTENT_TYPES: Record<string, string> = {
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
};

export type ProductRow = { id: string; image_path: string | null };

export type PlannedPhoto = {
  productIds: string[];
  path: string;
  thumbPath: string;
  contentType: string;
};

export type InvalidPhoto = { productId: string; path: string; reason: string };

export function thumbnailPath(path: string): string {
  return path.replace(/(\.[a-z]+)$/i, `-${THUMBNAIL_WIDTH}$1`);
}

/** Fotos a copiar (una por ruta, aunque dos productos la compartan) y las que no cumplen la regla. */
export function planMigration(rows: readonly ProductRow[]): {
  photos: PlannedPhoto[];
  invalid: InvalidPhoto[];
} {
  const byPath = new Map<string, PlannedPhoto>();
  const invalid: InvalidPhoto[] = [];
  for (const row of rows) {
    const path = row.image_path?.trim();
    if (!path) continue;
    if (!PHOTO_PATH_RE.test(path)) {
      invalid.push({ productId: row.id, path, reason: 'La ruta no es products/{id}/{uuid}.{ext}' });
      continue;
    }
    const existing = byPath.get(path);
    if (existing) {
      existing.productIds.push(row.id);
      continue;
    }
    const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
    byPath.set(path, {
      productIds: [row.id],
      path,
      thumbPath: thumbnailPath(path),
      contentType: CONTENT_TYPES[ext]!,
    });
  }
  const photos = [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
  return { photos, invalid };
}

export type Fetched = {
  status: number;
  contentType: string | null;
  cacheControl: string | null;
  sha256: string | null;
};

/** Problemas de una foto publicada frente a lo que se subió (vacío si está bien). */
export function verifyPublished(
  expected: { sha256: string; contentType: string },
  actual: Fetched,
): string[] {
  if (actual.status !== 200) return [`HTTP ${actual.status}`];
  const problems: string[] = [];
  if (actual.contentType?.split(';')[0]?.trim() !== expected.contentType) {
    problems.push(`tipo ${actual.contentType ?? '(sin tipo)'} en vez de ${expected.contentType}`);
  }
  if (actual.cacheControl !== IMAGE_CACHE_CONTROL) {
    problems.push(
      `Cache-Control «${actual.cacheControl ?? ''}» en vez de «${IMAGE_CACHE_CONTROL}»`,
    );
  }
  if (actual.sha256 !== expected.sha256) problems.push('los bytes no coinciden');
  return problems;
}
