/// <reference lib="dom" />
/**
 * Miniaturas de 400 px generadas en Chromium (el de Playwright, ya instalado para las pruebas):
 * el mismo lienzo que usa el panel, sin agregar dependencias como sharp. Mismo tipo que la foto
 * (WebP, PNG o JPEG), con la transparencia intacta y sin metadatos.
 */
import { chromium, type Browser, type Page } from '@playwright/test';
import { THUMBNAIL_WIDTH } from './plan.ts';

export type Thumbnailer = {
  make(
    bytes: Buffer,
    contentType: string,
  ): Promise<{ bytes: Buffer; width: number; source: number }>;
  close(): Promise<void>;
};

export async function createThumbnailer(): Promise<Thumbnailer> {
  const browser: Browser = await chromium.launch();
  const page: Page = await browser.newPage();
  return {
    async make(bytes, contentType) {
      const result = await page.evaluate(
        async ({ base64, type, max }) => {
          const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
          const bitmap = await createImageBitmap(new Blob([data], { type }));
          const side = Math.min(max, bitmap.width);
          const height = Math.round((bitmap.height * side) / bitmap.width);
          const canvas = document.createElement('canvas');
          canvas.width = side;
          canvas.height = height;
          const context = canvas.getContext('2d')!;
          context.imageSmoothingQuality = 'high';
          context.drawImage(bitmap, 0, 0, side, height);
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, type, type === 'image/png' ? undefined : 0.8),
          );
          if (!blob || blob.type !== type) throw new Error(`No se pudo generar ${type}`);
          const out = new Uint8Array(await blob.arrayBuffer());
          let binary = '';
          for (let i = 0; i < out.length; i += 0x8000) {
            binary += String.fromCharCode(...out.subarray(i, i + 0x8000));
          }
          return { base64: btoa(binary), width: side, source: bitmap.width };
        },
        { base64: bytes.toString('base64'), type: contentType, max: THUMBNAIL_WIDTH },
      );
      return {
        bytes: Buffer.from(result.base64, 'base64'),
        width: result.width,
        source: result.source,
      };
    },
    close: () => browser.close(),
  };
}
