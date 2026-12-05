import { getSupabase } from '@/shared/supabase';
import { toRequestError } from './request-error';

const CHUNK = 100;

/**
 * Publica u oculta productos (RF-38). Devuelve cuántos cambiaron. Por lotes: si un lote falla,
 * los anteriores ya quedaron guardados y el error lo dice.
 */
export async function setProductsVisibility(
  ids: readonly string[],
  isActive: boolean,
): Promise<number> {
  const supabase = await getSupabase();
  let changed = 0;
  for (let i = 0; i < ids.length; i += CHUNK) {
    const { data, error } = await supabase
      .from('products')
      .update({ is_active: isActive })
      .in('id', ids.slice(i, i + CHUNK))
      .select('id');
    if (error) {
      const action = isActive ? 'publicar' : 'ocultar';
      const done = changed > 0 ? ` (${changed} ya quedaron guardados)` : '';
      throw toRequestError(`${action} todos los productos${done}`, error);
    }
    changed += data.length;
  }
  return changed;
}
