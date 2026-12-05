import { useMemo } from 'react';
import { HELMETS_SLUG, useCategoryTree } from '@/catalog';
import { flattenCategories, subtreeIds } from '../model';

/** Árbol de categorías en el formato del panel. */
export function useAdminCategories() {
  const query = useCategoryTree();
  const tree = useMemo(() => query.data ?? [], [query.data]);
  const options = useMemo(() => flattenCategories(tree), [tree]);
  const helmetIds = useMemo(() => subtreeIds(tree, HELMETS_SLUG), [tree]);
  const idsFor = useMemo(() => (slug: string) => (slug ? subtreeIds(tree, slug) : null), [tree]);
  return { tree, options, helmetIds, idsFor, isLoading: query.isLoading, isError: query.isError };
}
