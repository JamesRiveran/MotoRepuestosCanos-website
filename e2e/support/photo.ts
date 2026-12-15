import type { Page } from '@playwright/test';

/** Colores de las cuatro columnas de la foto por zonas, de izquierda a derecha. */
export const ZONES = ['rojo', 'verde', 'azul', 'amarillo'] as const;
export type Zone = (typeof ZONES)[number];
const ZONE_COLORS = ['#ff0000', '#00c000', '#0000ff', '#ffd000'];

/**
 * Crea en el navegador una foto PNG de prueba (no hay archivos de fotos en el repositorio).
 * «bandas»: fondo, una franja y un círculo, para mirar. «zonas»: cuatro columnas de colores
 * distintos, para comprobar qué parte quedó en la foto guardada.
 */
export async function makeTestPhoto(
  page: Page,
  width: number,
  height: number,
  pattern: 'bandas' | 'zonas' = 'bandas',
): Promise<Buffer> {
  const dataUrl = await page.evaluate(
    ({ w, h, pattern, colors }) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext('2d')!;
      if (pattern === 'zonas') {
        colors.forEach((color, i) => {
          context.fillStyle = color;
          context.fillRect((w / colors.length) * i, 0, w / colors.length, h);
        });
      } else {
        context.fillStyle = '#2f6f9f';
        context.fillRect(0, 0, w, h);
        context.fillStyle = '#d61118';
        context.fillRect(0, h * 0.4, w, h * 0.2);
        context.fillStyle = '#fdfdfd';
        context.beginPath();
        context.arc(w / 2, h / 2, Math.min(w, h) * 0.25, 0, Math.PI * 2);
        context.fill();
      }
      return canvas.toDataURL('image/png');
    },
    { w: width, h: height, pattern, colors: ZONE_COLORS },
  );
  return Buffer.from(dataUrl.split(',')[1]!, 'base64');
}

/** Elige la foto en el campo del formulario (como «Elegir foto»). */
export async function pickTestPhoto(
  page: Page,
  width: number,
  height: number,
  pattern: 'bandas' | 'zonas' = 'bandas',
) {
  const buffer = await makeTestPhoto(page, width, height, pattern);
  await page
    .getByTestId('image-input')
    .setInputFiles({ name: 'foto-prueba.png', mimeType: 'image/png', buffer });
}

/** Zona de la foto por zonas a la que corresponde un color (null si es transparente o no cuadra). */
function zoneOf([r, g, b, a]: number[]): Zone | null {
  if ((a ?? 0) < 128) return null;
  if (r! > 200 && g! > 180 && b! < 80) return 'amarillo';
  if (r! > 200 && g! < 80 && b! < 80) return 'rojo';
  if (g! > 150 && r! < 80 && b! < 80) return 'verde';
  if (b! > 200 && r! < 80 && g! < 80) return 'azul';
  return null;
}

/**
 * Lee la foto guardada en el almacenamiento: tamaño, tipo, transparencia de una esquina y del
 * centro, y la zona de color en cada punto pedido (fracciones del ancho, a media altura).
 */
export async function inspectStoredPhoto(page: Page, url: string, samplesAt: number[] = []) {
  const raw = await page.evaluate(
    async ({ src, xs }) => {
      const response = await fetch(src);
      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const pixel = (x: number, y: number) => Array.from(context.getImageData(x, y, 1, 1).data);
      const middle = Math.floor(bitmap.height / 2);
      return {
        type: blob.type,
        bytes: blob.size,
        width: bitmap.width,
        height: bitmap.height,
        cornerAlpha: pixel(2, 2)[3],
        centerAlpha: pixel(bitmap.width / 2, middle)[3],
        samples: xs.map((x) => pixel(Math.floor(bitmap.width * x), middle)),
      };
    },
    { src: url, xs: samplesAt },
  );
  return { ...raw, zones: raw.samples.map(zoneOf) };
}
