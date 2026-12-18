import { verifyPanelUser } from './auth';
import { employeeMay } from './permissions';
import type { Deps, Env } from './types';

/*
 * /api/fotos: subir y borrar fotos de productos en R2 (solo administradores). Las fotos se leen
 * por el dominio público img.motorepuestoscanos.com, no por aquí (salvo en desarrollo local).
 *
 * POST   /api/fotos              multipart: productId, full (1200 px) y thumb (400 px) → { path }
 * DELETE /api/fotos?path=<ruta>  borra la foto y su miniatura
 */

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
/** Tope del cuerpo de una subida: dos fotos de 2 MB y el formulario. */
const MAX_BODY_BYTES = 2 * MAX_IMAGE_BYTES + 64 * 1024;
export const IMAGE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const UUID_RE = new RegExp(`^${UUID}$`, 'i');
/** Ruta de una foto (la grande): products/{id del producto}/{id de la foto}.{ext} */
export const PHOTO_PATH_RE = new RegExp(`^products/${UUID}/${UUID}\\.(webp|png|jpg)$`, 'i');

type ImageKind = { contentType: string; ext: 'webp' | 'png' | 'jpg' };

/** Tipo real de la foto por sus primeros bytes (no por lo que declara el navegador). */
export function sniffImage(bytes: Uint8Array): ImageKind | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') {
    return { contentType: 'image/webp', ext: 'webp' };
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((byte, i) => bytes[i] === byte)) {
    return { contentType: 'image/png', ext: 'png' };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: 'image/jpeg', ext: 'jpg' };
  }
  return null;
}

/** Ruta de la miniatura de 400 px: la misma de la foto con «-400» antes de la extensión. */
export function thumbnailPath(path: string): string {
  return path.replace(/(\.[a-z]+)$/i, '-400$1');
}

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

const errorBody = (message: string) => ({ error: message });

type ReadImage =
  { ok: true; bytes: ArrayBuffer; kind: ImageKind } | { ok: false; status: 400 | 413 | 415 };

async function readImage(value: FormDataEntryValue | null): Promise<ReadImage> {
  if (!value || typeof value === 'string') return { ok: false, status: 400 };
  if (value.size > MAX_IMAGE_BYTES) return { ok: false, status: 413 };
  const bytes = await value.arrayBuffer();
  const kind = sniffImage(new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 16)));
  if (!kind) return { ok: false, status: 415 };
  return { ok: true, bytes, kind };
}

const MESSAGES = {
  400: 'Faltan la foto o su miniatura',
  413: 'La foto pesa más de 2 MB',
  415: 'Solo fotos WebP, PNG o JPEG',
} as const;

async function upload(request: Request, env: Env, deps: Deps): Promise<Response> {
  const length = Number(request.headers.get('Content-Length') ?? '0');
  if (length > MAX_BODY_BYTES) return json(413, errorBody(MESSAGES[413]));
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, errorBody('Se esperaba multipart/form-data'));
  }
  const productId = form.get('productId');
  if (typeof productId !== 'string' || !UUID_RE.test(productId)) {
    return json(400, errorBody('productId no es un id válido'));
  }
  const full = await readImage(form.get('full'));
  if (!full.ok) return json(full.status, errorBody(MESSAGES[full.status]));
  const thumb = await readImage(form.get('thumb'));
  if (!thumb.ok) return json(thumb.status, errorBody(MESSAGES[thumb.status]));
  if (thumb.kind.ext !== full.kind.ext) {
    return json(415, errorBody('La foto y su miniatura deben ser del mismo tipo'));
  }

  // El nombre lo pone el servidor: nunca se sobrescribe una foto existente
  const path = `products/${productId.toLowerCase()}/${deps.randomId()}.${full.kind.ext}`;
  const options = (contentType: string) => ({
    httpMetadata: { contentType, cacheControl: IMAGE_CACHE_CONTROL },
  });
  await env.PRODUCT_IMAGES.put(path, full.bytes, options(full.kind.contentType));
  try {
    await env.PRODUCT_IMAGES.put(thumbnailPath(path), thumb.bytes, options(thumb.kind.contentType));
  } catch (error) {
    await env.PRODUCT_IMAGES.delete(path);
    throw error;
  }
  return json(201, { path });
}

async function remove(url: URL, env: Env): Promise<Response> {
  const path = url.searchParams.get('path') ?? '';
  if (!PHOTO_PATH_RE.test(path)) return json(400, errorBody('Ruta de foto no válida'));
  await env.PRODUCT_IMAGES.delete([path, thumbnailPath(path)]);
  return json(200, { deleted: path });
}

/** Solo en desarrollo local: sirve la foto del R2 simulado o redirige a la copia publicada. */
async function serveLocal(key: string, env: Env): Promise<Response> {
  const fallback = env.LOCAL_IMAGES_FALLBACK;
  if (!fallback) return json(404, errorBody('No encontrado'));
  const isThumb = /-400\.(webp|png|jpg)$/i.test(key);
  const photo = isThumb ? key.replace(/-400(\.[a-z]+)$/i, '$1') : key;
  if (!PHOTO_PATH_RE.test(photo)) return json(400, errorBody('Ruta de foto no válida'));
  const object = await env.PRODUCT_IMAGES.get(key);
  if (!object) return Response.redirect(`${fallback.replace(/\/+$/, '')}/${key}`, 302);
  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    },
  });
}

export async function handlePhotos(
  request: Request,
  env: Env,
  deps: Deps,
  url: URL,
): Promise<Response> {
  if (request.method === 'GET' && url.pathname.startsWith('/api/fotos/')) {
    return serveLocal(decodeURIComponent(url.pathname.slice('/api/fotos/'.length)), env);
  }
  if (url.pathname !== '/api/fotos') return json(404, errorBody('No encontrado'));
  if (request.method !== 'POST' && request.method !== 'DELETE') {
    return new Response(null, { status: 405, headers: { Allow: 'POST, DELETE' } });
  }
  const auth = await verifyPanelUser(request.headers.get('Authorization'), {
    supabaseUrl: env.SUPABASE_URL,
    jwks: deps.jwks,
    now: deps.now(),
  });
  if (!auth.ok) {
    return json(auth.status, errorBody(auth.status === 401 ? 'Inicia sesión' : auth.reason));
  }
  if (auth.role === 'employee') {
    // Subir exige «fotos.editar»; borrar, eso o «productos.eliminar» (al eliminar un producto se
    // borra su foto). Se pregunta a Supabase con el token del empleado: vale lo que diga ahora.
    const modules =
      request.method === 'POST'
        ? (['fotos.editar'] as const)
        : (['fotos.editar', 'productos.eliminar'] as const);
    const verdict = await employeeMay(deps.hasPermission, auth.token, modules);
    if (verdict === 'error') return json(503, errorBody('No se pudo comprobar el permiso'));
    if (verdict === 'no') return json(403, errorBody('Sin permiso para las fotos'));
  }
  return request.method === 'POST' ? upload(request, env, deps) : remove(url, env);
}
