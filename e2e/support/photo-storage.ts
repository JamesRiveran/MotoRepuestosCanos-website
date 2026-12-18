import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

/*
 * Fotos de productos en las pruebas (R2 desde el 18-dic). Contra un sitio publicado
 * (E2E_BASE_URL) se usan el Worker y el bucket reales. Contra el build local (`vite preview`) no hay
 * Worker: `wrangler dev` necesita workerd.exe, que el Control de aplicaciones de Windows bloquea en
 * la PC de desarrollo. Entonces /api/fotos se simula aquí (mismas reglas que worker/photos.ts: pide
 * el token, guarda foto y miniatura con un nombre nuevo, borra las dos) y las fotos se sirven desde
 * memoria. El Worker real tiene sus pruebas en worker/handler.test.ts.
 */

/** Sitio publicado bajo prueba, o null si es el build local. */
export const REMOTE_SITE = process.env.E2E_BASE_URL?.replace(/\/+$/, '') || null;

const PHOTO_URL = /\/(products\/[0-9a-f-]{36}\/[0-9a-f-]{36}(?:-400)?\.(?:webp|png|jpg))$/i;
const EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
};

type Stored = { body: Buffer; contentType: string };
const stores = new WeakMap<Page, Map<string, Stored>>();

const thumbnailOf = (path: string) => path.replace(/(\.[a-z]+)$/i, '-400$1');

/** Partes de un multipart/form-data (suficiente para lo que envía el panel). */
function parseMultipart(body: Buffer, contentType: string) {
  const boundary = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  const marker = `--${boundary?.[1] ?? boundary?.[2]}`;
  const parts = new Map<string, Stored>();
  const text = body.toString('latin1');
  for (const chunk of text.split(marker).slice(1, -1)) {
    const split = chunk.indexOf('\r\n\r\n');
    const head = chunk.slice(0, split);
    const value = chunk.slice(split + 4, -2);
    const name = /name="([^"]+)"/.exec(head)?.[1];
    const type = /Content-Type:\s*([^\r\n]+)/i.exec(head)?.[1]?.trim() ?? 'text/plain';
    if (name) parts.set(name, { body: Buffer.from(value, 'latin1'), contentType: type });
  }
  return parts;
}

/**
 * Prepara las fotos para la página: contra el build local simula /api/fotos y sirve desde memoria
 * las fotos subidas; contra un sitio publicado no hace nada (usa el Worker y R2 reales).
 */
export async function setupPhotoStorage(page: Page) {
  if (REMOTE_SITE) return;
  const store = new Map<string, Stored>();
  stores.set(page, store);

  await page.route('**/api/fotos**', async (route) => {
    const request = route.request();
    if (!/^Bearer \S+$/.test((await request.headerValue('authorization')) ?? '')) {
      return route.fulfill({ status: 401, json: { error: 'Inicia sesión' } });
    }
    if (request.method() === 'POST') {
      const parts = parseMultipart(
        request.postDataBuffer() ?? Buffer.alloc(0),
        (await request.headerValue('content-type')) ?? '',
      );
      const productId = parts.get('productId')?.body.toString();
      const full = parts.get('full');
      const thumb = parts.get('thumb');
      const ext = full && EXTENSIONS[full.contentType];
      if (!productId || !full || !thumb || !ext || thumb.contentType !== full.contentType) {
        return route.fulfill({ status: 400, json: { error: 'Subida incompleta' } });
      }
      const path = `products/${productId}/${randomUUID()}.${ext}`;
      store.set(path, full);
      store.set(thumbnailOf(path), thumb);
      return route.fulfill({ status: 201, json: { path } });
    }
    if (request.method() === 'DELETE') {
      const path = new URL(request.url()).searchParams.get('path') ?? '';
      store.delete(path);
      store.delete(thumbnailOf(path));
      return route.fulfill({ status: 200, json: { deleted: path } });
    }
    return route.fulfill({ status: 405 });
  });

  // Las fotos subidas en esta prueba se sirven desde memoria; las demás, de la red como siempre
  await page.route(PHOTO_URL, async (route) => {
    const path = PHOTO_URL.exec(new URL(route.request().url()).pathname)?.[1];
    const photo = path ? store.get(path) : undefined;
    if (!photo) return route.continue();
    return route.fulfill({
      status: 200,
      body: photo.body,
      headers: { 'Content-Type': photo.contentType, 'Access-Control-Allow-Origin': '*' },
    });
  });
}

/** Espera la subida de la foto al guardar y devuelve la ruta que respondió /api/fotos. */
export async function waitForPhotoUpload(page: Page): Promise<string> {
  const response = await page.waitForResponse(
    (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/fotos',
  );
  expect(response.status(), 'POST /api/fotos').toBe(201);
  const { path } = (await response.json()) as { path: string };
  expect(path).toMatch(/^products\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|png|jpg)$/);
  return path;
}

/**
 * Bytes y tipo de una foto publicada (sin pasar por el CORS de la página). Con `fromBucket`, la
 * pide con un parámetro único para saltarse la caché de Cloudflare y leer lo que hay en R2: las
 * fotos se sirven `immutable` y una borrada sigue en la caché hasta que se purga (ver CLAUDE.md).
 */
export async function readPhoto(
  page: Page,
  url: string,
  { fromBucket = false } = {},
): Promise<{ status: number; body: Buffer; contentType: string }> {
  const path = PHOTO_URL.exec(new URL(url).pathname)?.[1];
  const local = path ? stores.get(page)?.get(path) : undefined;
  if (local) return { status: 200, ...local };
  if (!REMOTE_SITE) return { status: 404, body: Buffer.alloc(0), contentType: '' };
  const target = new URL(url);
  if (fromBucket) target.searchParams.set('verificacion', `${Date.now()}-${Math.random()}`);
  const response = await page.request.get(target.href, { maxRedirects: 0 });
  return {
    status: response.status(),
    body: await response.body(),
    contentType: response.headers()['content-type'] ?? '',
  };
}
