import { getSupabase } from '@/shared/supabase';
import type { CatalogFacets } from '../model';

/**
 * Los tipos generados no admiten null en los argumentos de una función; para `catalog_facets`,
 * `tag_limit` null significa «todas las etiquetas» (v2.16).
 */
const ALL_TAGS = null as unknown as number;

/**
 * Tallas, colores y todas las marcas o modelos de una categoría, de la más usada a la menos (RPC
 * `catalog_facets` con `tag_limit` null, v2.16): el filtro muestra las 30 primeras y su campo
 * busca entre todas; la lupa sugiere las primeras.
 */
export async function getFacets(cat?: string): Promise<CatalogFacets> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc('catalog_facets', {
    category_slug: cat || undefined,
    tag_limit: ALL_TAGS,
  });

  if (error) throw new Error(`No se pudieron cargar los filtros: ${error.message}`);

  const row = data[0];
  return { sizes: row?.sizes ?? [], colors: row?.colors ?? [], tags: row?.tags ?? [] };
}
