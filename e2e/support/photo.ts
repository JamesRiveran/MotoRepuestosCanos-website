import type { Page } from '@playwright/test';

/**
 * Crea en el navegador una foto PNG de prueba (no hay archivos de fotos en el repositorio): fondo
 * de color, una franja horizontal y un círculo en el centro, para que el encuadre se note.
 */
export async function makeTestPhoto(page: Page, width: number, height: number): Promise<Buffer> {
  const dataUrl = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#2f6f9f';
      context.fillRect(0, 0, w, h);
      context.fillStyle = '#d61118';
      context.fillRect(0, h * 0.4, w, h * 0.2);
      context.fillStyle = '#fdfdfd';
      context.beginPath();
      context.arc(w / 2, h / 2, Math.min(w, h) * 0.25, 0, Math.PI * 2);
      context.fill();
      return canvas.toDataURL('image/png');
    },
    [width, height] as const,
  );
  return Buffer.from(dataUrl.split(',')[1]!, 'base64');
}

/** Elige la foto en el campo del formulario (como «Elegir foto»). */
export async function pickTestPhoto(page: Page, width: number, height: number) {
  const buffer = await makeTestPhoto(page, width, height);
  await page
    .getByTestId('image-input')
    .setInputFiles({ name: 'foto-prueba.png', mimeType: 'image/png', buffer });
}

/** Tamaño, tipo y transparencia de una esquina de la foto publicada en el almacenamiento. */
export async function inspectStoredPhoto(page: Page, url: string) {
  return page.evaluate(async (src) => {
    const response = await fetch(src);
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const corner = context.getImageData(2, 2, 1, 1).data;
    const center = context.getImageData(bitmap.width / 2, bitmap.height / 2, 1, 1).data;
    return {
      type: blob.type,
      bytes: blob.size,
      width: bitmap.width,
      height: bitmap.height,
      cornerAlpha: corner[3],
      centerAlpha: center[3],
    };
  }, url);
}
