import { fitSize, type Pixels } from '../model';
import type { LoadedImage } from './load-image';

function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Sin lienzo');
  return { canvas, context };
}

/** Píxeles de la foto reducida (sin agrandar) a `maxSide` de lado mayor. */
export function readPixels(image: LoadedImage, maxSide: number): Pixels {
  const { width, height } = fitSize(image.width, image.height, maxSide);
  const { context } = canvasOf(width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image.element, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  return { width, height, data };
}

/** Convierte los píxeles sin fondo en una foto (PNG sin pérdida) lista para encuadrar. */
export async function pixelsToImage(pixels: Pixels, name: string): Promise<LoadedImage> {
  const { canvas, context } = canvasOf(pixels.width, pixels.height);
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width), 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('No se pudo crear la imagen');
  const url = URL.createObjectURL(blob);
  const element = new Image();
  element.src = url;
  try {
    await element.decode();
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  return { url, element, width: pixels.width, height: pixels.height, name, transparent: true };
}
