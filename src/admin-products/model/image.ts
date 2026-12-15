export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type ImageCheck = { ok: true } | { ok: false; message: string };

/**
 * Valida el archivo elegido o pegado (RF-29): JPEG, PNG o WebP, de cualquier peso. Lo que se sube
 * no es el archivo: es la foto encuadrada que se genera en el navegador (ver `crop.ts`).
 */
export function checkImage(file: { type: string }): ImageCheck {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: 'Usa una foto JPG, PNG o WebP.' };
  }
  return { ok: true };
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** Ruta en el bucket: products/{product_id}/{uuid}.{ext} (un nombre nuevo en cada reemplazo). */
export function imageStoragePath(productId: string, fileId: string, type: string): string {
  return `products/${productId}/${fileId}.${EXTENSIONS[type] ?? 'webp'}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}
