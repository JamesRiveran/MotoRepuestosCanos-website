import type { CategoryNode } from '@/catalog';

type Path = readonly CategoryNode[];

/**
 * Categoría principal para las migas de pan: la más específica (ruta más larga). Si empatan,
 * la primera por nombre, para que siempre sea la misma.
 */
export function primaryCategoryPath(paths: readonly Path[]): CategoryNode[] {
  const valid = paths.filter((path) => path.length > 0);
  const best = [...valid].sort(
    (a, b) =>
      b.length - a.length || (a.at(-1)?.name ?? '').localeCompare(b.at(-1)?.name ?? '', 'es'),
  )[0];
  return best ? [...best] : [];
}

/** Otras categorías del producto (RN-04), sin repetir la principal ni sus secciones superiores. */
export function otherCategories(paths: readonly Path[], primary: Path): CategoryNode[] {
  const shown = new Set(primary.map((node) => node.slug));
  const others = new Map<string, CategoryNode>();
  for (const path of paths) {
    const leaf = path.at(-1);
    if (leaf && !shown.has(leaf.slug)) others.set(leaf.slug, leaf);
  }
  return [...others.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}
