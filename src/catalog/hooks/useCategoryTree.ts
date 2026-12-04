import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { findCategoryPath } from '../model';
import { getCategoryTree } from '../services';
import { catalogKeys } from './query-keys';

/** El árbol cambia muy poco: se conserva en caché durante la visita. */
const ONE_HOUR = 60 * 60 * 1000;

export function useCategoryTree() {
  return useQuery({
    queryKey: catalogKeys.categories(),
    queryFn: getCategoryTree,
    staleTime: ONE_HOUR,
  });
}

/** Árbol, ruta hasta la categoría elegida y traductor de slug a nombre. */
export function useCategoryContext(cat: string) {
  const query = useCategoryTree();
  const tree = useMemo(() => query.data ?? [], [query.data]);
  const path = useMemo(() => (cat ? findCategoryPath(tree, cat) : []), [tree, cat]);

  const categoryName = useMemo(() => {
    const names = new Map<string, string>();
    const visit = (nodes: typeof tree) =>
      nodes.forEach((node) => {
        names.set(node.slug, node.name);
        visit(node.children);
      });
    visit(tree);
    return (slug: string) => names.get(slug);
  }, [tree]);

  return { tree, path, categoryName, isLoading: query.isLoading, isError: query.isError };
}
