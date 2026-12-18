import {
  drawParams,
  hasMargins,
  IMAGE_MAX_BYTES,
  outputSize,
  TRANSPARENT_PNG_MAX_BYTES,
  transparentPngSizes,
  type Crop,
  type ImageSize,
} from '../model';

const QUALITIES = [0.85, 0.7, 0.55];
/** Ancho de la miniatura (tarjetas, carrito, lupa, panel); igual que THUMBNAIL_WIDTH del catálogo. */
export const THUMBNAIL_SIZE = 400;
const THUMBNAIL_QUALITY = 0.8;

/** Foto lista para subir: la grande (ficha) y su miniatura, del mismo tipo. */
export type RenderedPhoto = { full: Blob; thumb: Blob };

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

function draw(source: CanvasImageSource, image: ImageSize, crop: Crop, size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  const p = drawParams(image, crop, size);
  // El lienzo empieza transparente: los márgenes de «Mostrar completa» quedan sin pintar
  context.drawImage(source, p.sx, p.sy, p.sw, p.sh, p.dx, p.dy, p.dw, p.dh);
  return canvas;
}

/**
 * Genera la foto grande (ver `renderFull`) y su miniatura de 400 px como máximo, del mismo tipo y
 * dibujada desde la original con el mismo encuadre. Devuelve null si alguna no se pudo generar.
 */
export async function renderCrop(
  source: CanvasImageSource,
  image: ImageSize,
  crop: Crop,
  sourceTransparent = false,
): Promise<RenderedPhoto | null> {
  const rendered = await renderFull(source, image, crop, sourceTransparent);
  if (!rendered) return null;
  const canvas = draw(source, image, crop, Math.min(THUMBNAIL_SIZE, rendered.size));
  if (!canvas) return null;
  const quality = rendered.blob.type === 'image/png' ? undefined : THUMBNAIL_QUALITY;
  const thumb = await toBlob(canvas, rendered.blob.type, quality);
  if (!thumb || thumb.type !== rendered.blob.type) return null;
  return { full: rendered.blob, thumb };
}

/**
 * Genera la foto que se sube: cuadrada, 1200 px como máximo, WebP (con transparencia si se quitó el
 * fondo o se usó «Mostrar completa») y sin metadatos (un lienzo no guarda EXIF). Si el navegador no
 * sabe crear WebP (Safari del iPhone), usa PNG cuando hay transparencia, achicado hasta 500 KB o
 * menos (v2.12), y JPEG cuando no. Devuelve null si no logra un tamaño aceptable.
 */
async function renderFull(
  source: CanvasImageSource,
  image: ImageSize,
  crop: Crop,
  sourceTransparent: boolean,
): Promise<{ blob: Blob; size: number } | null> {
  const transparent = sourceTransparent || hasMargins(image, crop);
  const full = outputSize(image, crop);
  const first = draw(source, image, crop, full);
  if (!first) return null;
  const probe = await toBlob(first, 'image/webp', QUALITIES[0]);
  if (probe?.type === 'image/webp') {
    for (const size of [full, Math.round(full * 0.75), Math.round(full * 0.5)]) {
      const canvas = size === full ? first : draw(source, image, crop, size);
      if (!canvas) return null;
      for (const quality of QUALITIES) {
        const webp = await toBlob(canvas, 'image/webp', quality);
        if (webp && webp.size <= IMAGE_MAX_BYTES) return { blob: webp, size };
      }
    }
    return null;
  }
  if (transparent) {
    let last: { blob: Blob; size: number } | null = null;
    for (const size of transparentPngSizes(full)) {
      const canvas = size === full ? first : draw(source, image, crop, size);
      if (!canvas) return null;
      const png = await toBlob(canvas, 'image/png');
      last = png && { blob: png, size };
      if (png && png.size <= TRANSPARENT_PNG_MAX_BYTES) return last;
    }
    return last && last.blob.size <= IMAGE_MAX_BYTES ? last : null;
  }
  for (const size of [full, Math.round(full * 0.75), Math.round(full * 0.5)]) {
    const canvas = size === full ? first : draw(source, image, crop, size);
    if (!canvas) return null;
    const jpegs = await Promise.all(QUALITIES.map((q) => toBlob(canvas, 'image/jpeg', q)));
    const fits = jpegs.find((blob) => blob && blob.size <= IMAGE_MAX_BYTES);
    if (fits) return { blob: fits, size };
  }
  return null;
}
