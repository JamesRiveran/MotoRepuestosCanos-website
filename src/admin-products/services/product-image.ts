import { env } from '@/shared/config';
import { getSupabase } from '@/shared/supabase';
import { toRequestError } from './request-error';

const bucket = async () => (await getSupabase()).storage.from(env.storageBucket);

/** Sube la foto con un nombre nuevo (nunca sobrescribe). */
export async function uploadProductImage(
  path: string,
  file: Blob,
  contentType: string,
): Promise<void> {
  const { error } = await (
    await bucket()
  ).upload(path, file, {
    contentType,
    upsert: false,
    cacheControl: '31536000',
  });
  if (error) throw toRequestError('subir la foto', { message: error.message, name: error.name });
}

/** Borra una foto. Devuelve false si no se pudo (queda un archivo sin uso, no rompe nada). */
export async function removeProductImage(path: string): Promise<boolean> {
  const { data, error } = await (await bucket()).remove([path]);
  return !error && data.length > 0;
}
