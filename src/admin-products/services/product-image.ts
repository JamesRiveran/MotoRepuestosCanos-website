import { getSupabase } from '@/shared/supabase';
import { AdminRequestError } from '../model';

/*
 * Fotos de productos en Cloudflare R2 (18-dic), por la ruta /api/fotos del Worker del sitio, que
 * verifica el JWT de la sesión y el rol de administrador. Sin claves de R2 en el navegador. Solo
 * funciona en el dominio servido por Cloudflare: la copia de respaldo en Vercel no sube fotos.
 */
const ENDPOINT = '/api/fotos';

/** Código de AdminRequestError según el estado HTTP (para el mensaje que se muestra). */
function codeFor(status: number): string | null {
  if (status === 401) return 'PGRST303';
  if (status === 403) return '42501';
  return null;
}

async function authorization(action: string): Promise<string> {
  const { data } = await (await getSupabase()).auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new AdminRequestError(action, 'PGRST303');
  return `Bearer ${token}`;
}

async function send(action: string, input: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (error) {
    throw new AdminRequestError(action, 'network', String(error));
  }
}

/**
 * Sube la foto (1200 px) y su miniatura (400 px) del producto. El nombre lo pone el servidor
 * (nunca sobrescribe): devuelve la ruta que se guarda en `image_path`.
 */
export async function uploadProductImage(
  productId: string,
  full: Blob,
  thumb: Blob,
): Promise<string> {
  const action = 'subir la foto';
  const form = new FormData();
  form.set('productId', productId);
  form.set('full', full, 'foto');
  form.set('thumb', thumb, 'miniatura');
  const response = await send(action, ENDPOINT, {
    method: 'POST',
    headers: { Authorization: await authorization(action) },
    body: form,
  });
  const body = (await response.json().catch(() => null)) as { path?: unknown } | null;
  if (!response.ok || typeof body?.path !== 'string') {
    throw new AdminRequestError(action, codeFor(response.status), `HTTP ${response.status}`);
  }
  return body.path;
}

/** Borra una foto y su miniatura. Devuelve false si no se pudo (queda un archivo sin uso). */
export async function removeProductImage(path: string): Promise<boolean> {
  try {
    const response = await fetch(`${ENDPOINT}?path=${encodeURIComponent(path)}`, {
      method: 'DELETE',
      headers: { Authorization: await authorization('borrar la foto') },
    });
    return response.ok;
  } catch {
    return false;
  }
}
