import { handlePhotos, json } from './photos';
import type { Deps, Env } from './types';

/** Atiende /api/*; cualquier otra ruta la sirven los archivos estáticos, igual que antes. */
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
  return env.ASSETS.fetch(request);
}
