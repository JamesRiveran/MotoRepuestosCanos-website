import { catalogHref, useCategoryTree } from '@/catalog';

export type HomeSection = {
  id: string;
  name: string;
  href: string;
  /** Categorías que tiene dentro. */
  childCount: number;
  featured: boolean;
};

/** Secciones del catálogo para el inicio; las de `featuredSlugs` se resaltan (RF-49). */
export function useHomeSections(featuredSlugs: readonly string[]) {
  const query = useCategoryTree();
  const sections: HomeSection[] = (query.data ?? []).map((node) => ({
    id: node.id,
    name: node.name,
    href: catalogHref({ cat: node.slug }),
    childCount: node.children.length,
    featured: featuredSlugs.includes(node.slug),
  }));
  return { sections, isLoading: query.isLoading, isError: query.isError };
}
