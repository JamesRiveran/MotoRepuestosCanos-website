import {
  drawParams,
  hasMargins,
  IMAGE_MAX_BYTES,
  outputSize,
  type Crop,
  type ImageSize,
} from '../model';

const QUALITIES = [0.85, 0.7, 0.55];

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
 * Genera la foto que se sube: cuadrada, 1200 px como máximo, WebP (con transparencia si se usó
 * «Mostrar completa») y sin metadatos (un lienzo no guarda EXIF). Si el navegador no sabe crear
 * WebP, usa PNG cuando hay márgenes transparentes y JPEG cuando no. Devuelve null si no logra
 * dejarla por debajo de 2 MB.
 */
export async function renderCrop(
  source: CanvasImageSource,
  image: ImageSize,
  crop: Crop,
): Promise<Blob | null> {
  const transparent = hasMargins(image, crop);
  const full = outputSize(image, crop);
  for (const size of [full, Math.round(full * 0.75), Math.round(full * 0.5)]) {
    const canvas = draw(source, image, crop, size);
    if (!canvas) return null;
    for (const quality of QUALITIES) {
      const webp = await toBlob(canvas, 'image/webp', quality);
      if (webp?.type !== 'image/webp') break; // sin WebP: se prueba el formato de respaldo
      if (webp.size <= IMAGE_MAX_BYTES) return webp;
    }
    const fallback = transparent
      ? [await toBlob(canvas, 'image/png')]
      : await Promise.all(QUALITIES.map((q) => toBlob(canvas, 'image/jpeg', q)));
    const fits = fallback.find((blob) => blob && blob.size <= IMAGE_MAX_BYTES);
    if (fits) return fits;
  }
  return null;
}
