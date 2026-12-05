import { getSupabase } from '@/shared/supabase';

/** Etiquetas existentes que contienen el texto (sugerencias del formulario). */
export async function searchTags(query: string): Promise<string[]> {
  const supabase = await getSupabase();
  const q = query.replace(/[%_\\]/g, '').trim();
  if (!q) return [];
  const { data, error } = await supabase
    .from('tags')
    .select('name')
    .ilike('name', `%${q}%`)
    .order('name')
    .limit(8);
  if (error) return [];
  return data.map((row) => row.name);
}
