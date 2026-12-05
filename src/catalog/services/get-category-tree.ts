import { getSupabase } from '@/shared/supabase';
import { buildCategoryTree, type CategoryNode } from '../model';

/** Árbol completo de categorías: secciones → categorías → subcategorías. */
export async function getCategoryTree(): Promise<CategoryNode[]> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name, parent_id, sort_order');

  if (error) throw new Error(`No se pudieron cargar las categorías: ${error.message}`);

  return buildCategoryTree(
    data.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      parentId: row.parent_id,
      sortOrder: row.sort_order,
    })),
  );
}
