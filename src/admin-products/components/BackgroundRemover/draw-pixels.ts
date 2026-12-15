import type { Pixels } from '../../model';

/** Pinta los píxeles en el lienzo de la vista previa (aparte para simularlo en las pruebas). */
export function drawPixels(canvas: HTMLCanvasElement, pixels: Pixels) {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width), 0, 0);
}
