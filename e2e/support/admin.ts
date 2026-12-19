import { createClient } from '@supabase/supabase-js';
import { expect, type Page } from '@playwright/test';
import { REMOTE_SITE } from './photo-storage';

/** Prefijo del SKU de los productos que crean las pruebas: así se reconocen para borrarlos. */
export const E2E_SKU_PREFIX = 'E2E-';

/** Credenciales del administrador de prueba, desde .env.local. null si no están. */
export function adminCredentials(): { email: string; password: string } | null {
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  return email && password ? { email, password } : null;
}

export const MISSING_CREDENTIALS =
  'Faltan E2E_ADMIN_EMAIL y E2E_ADMIN_PASSWORD en .env.local (administrador de prueba).';

/** Inicia sesión en el panel con el formulario real. */
export async function signIn(page: Page, credentials: { email: string; password: string }) {
  await page.goto('/admin/login');
  await page.getByLabel('Correo electrónico').fill(credentials.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: /Ingresar/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible();
}

/**
 * Red de seguridad: borra con la sesión del administrador de prueba (la RLS lo permite) todo
 * producto cuyo SKU empiece con `skuPrefix` (por omisión, cualquiera de prueba), por ejemplo si una
 * prueba falló a medias, y también sus fotos en R2 (por /api/fotos del sitio publicado; contra el
 * build local las fotos viven solo en la memoria de la prueba, ver photo-storage.ts). Cada archivo
 * de pruebas usa su propio prefijo para no borrar lo que otro está usando en paralelo. Devuelve
 * cuántos borró.
 */
export async function deleteLeftoverTestProducts(
  credentials: { email: string; password: string },
  skuPrefix = E2E_SKU_PREFIX,
): Promise<number> {
  if (!skuPrefix.startsWith(E2E_SKU_PREFIX)) throw new Error('Solo se borran productos de prueba');
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY');
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { error: signInError } = await client.auth.signInWithPassword(credentials);
  if (signInError) throw signInError;
  try {
    const { data, error } = await client
      .from('products')
      .delete()
      .like('sku', `${skuPrefix}%`)
      .select('id, image_path');
    if (error) throw error;
    const images = data.flatMap((row) => (row.image_path ? [row.image_path] : []));
    if (images.length > 0 && REMOTE_SITE) {
      const { data: auth } = await client.auth.getSession();
      for (const path of images) {
        const response = await fetch(`${REMOTE_SITE}/api/fotos?path=${encodeURIComponent(path)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${auth.session?.access_token}` },
        });
        if (!response.ok) throw new Error(`No se pudo borrar ${path}: HTTP ${response.status}`);
      }
    }
    return data.length;
  } finally {
    await client.auth.signOut();
  }
}
