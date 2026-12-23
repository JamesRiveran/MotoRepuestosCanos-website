import { catalogHref, useCategoryTree } from '@/catalog';
import type { ResponsivePhoto } from '@/shared/config';

export type HomeSection = {
  id: string;
  name: string;
  href: string;
  /** Categorías que tiene dentro. */
  childCount: number;
  featured: boolean;
  /** Foto propia del negocio (v2.22, D2); sin foto, la tarjeta se ve sin ella. */
  photo: ResponsivePhoto | null;
};

/**
 * Secciones del catálogo para el inicio; las de `featuredSlugs` se resaltan (RF-49) y cada una
 * lleva su foto de `photos` si el negocio la entregó.
 */
export function useHomeSections(
  featuredSlugs: readonly string[],
  photos: Readonly<Record<string, ResponsivePhoto>> = {},
) {
  const query = useCategoryTree();
  const sections: HomeSection[] = (query.data ?? []).map((node) => ({
    id: node.id,
    name: node.name,
    href: catalogHref({ cat: node.slug }),
    childCount: node.children.length,
    featured: featuredSlugs.includes(node.slug),
    photo: (Object.hasOwn(photos, node.slug) && photos[node.slug]) || null,
  }));
  return { sections, isLoading: query.isLoading, isError: query.isError };
}
