import { getSupabase } from '@/shared/supabase';
import type { CatalogFacets } from '../model';

/** Tallas, colores y marcas o modelos frecuentes dentro de una categoría (RPC `catalog_facets`). */
export async function getFacets(cat?: string): Promise<CatalogFacets> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc('catalog_facets', {
    category_slug: cat || undefined,
  });

  if (error) throw new Error(`No se pudieron cargar los filtros: ${error.message}`);

  const row = data[0];
  return { sizes: row?.sizes ?? [], colors: row?.colors ?? [], tags: row?.tags ?? [] };
}
