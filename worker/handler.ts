import { handlePhotos, json } from './photos';
import type { Deps, Env } from './types';

/**
 * Atiende /api/* y lo que no coincide con un archivo de dist/ (wrangler.jsonc:
 * `not_found_handling: "none"`): una página de la SPA recibe index.html y un archivo inexistente
 * de /assets/ recibe 404 sin caché. Antes Cloudflare respondía index.html con 200 y, por _headers,
 * con `immutable` por un año: un CSS o JS de otra versión quedaba guardado como HTML.
 */
export async function handleRequest(request: Request, env: Env, deps: Deps): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === '/api/fotos' || url.pathname.startsWith('/api/fotos/')) {
    try {
      return await handlePhotos(request, env, deps, url);
    } catch {
      return json(500, { error: 'No se pudo completar la operación con la foto' });
    }
  }
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    return json(404, { error: 'No encontrado' });
  }
  return serveStatic(request, env, url);
}

/** Respuesta de un archivo que no existe: nadie la guarda (ni el navegador ni Cloudflare). */
const missingFile = () =>
  new Response('No encontrado', {
    status: 404,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
  });

async function serveStatic(request: Request, env: Env, url: URL): Promise<Response> {
  const response = await env.ASSETS.fetch(request);
  if (response.status !== 404) return response;
  if (url.pathname.startsWith('/assets/')) return missingFile();
  if (request.method !== 'GET' && request.method !== 'HEAD') return response;
  // Ruta de la SPA (/productos/…): la página de la aplicación, con la caché de siempre
  return env.ASSETS.fetch(new Request(new URL('/', url), request));
}
