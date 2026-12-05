import type { CategoryNode } from '@/catalog';

/** Categoría con su ruta legible («Sistema eléctrico › Encendido») para elegirla en el formulario. */
export type CategoryOption = { id: string; slug: string; label: string; ancestorIds: string[] };

/** Aplana el árbol en opciones ordenadas como el árbol. */
export function flattenCategories(tree: readonly CategoryNode[]): CategoryOption[] {
  const out: CategoryOption[] = [];
  const visit = (nodes: readonly CategoryNode[], trail: CategoryNode[]) => {
    for (const node of nodes) {
      const path = [...trail, node];
      out.push({
        id: node.id,
        slug: node.slug,
        label: path.map((n) => n.name).join(' › '),
        ancestorIds: trail.map((n) => n.id),
      });
      visit(node.children, path);
    }
  };
  visit(tree, []);
  return out;
}

/** Ids de la categoría con ese slug y de todas sus subcategorías. Vacío si no existe. */
export function subtreeIds(tree: readonly CategoryNode[], slug: string): string[] {
  const find = (nodes: readonly CategoryNode[]): CategoryNode | undefined => {
    for (const node of nodes) {
      if (node.slug === slug) return node;
      const hit = find(node.children);
      if (hit) return hit;
    }
    return undefined;
  };
  const root = find(tree);
  if (!root) return [];
  const ids: string[] = [];
  const collect = (node: CategoryNode) => {
    ids.push(node.id);
    node.children.forEach(collect);
  };
  collect(root);
  return ids;
}

/** El producto está en Cascos o en alguna de sus subcategorías (talla y colores, v2.1). */
export function isInSubtree(categoryIds: readonly string[], subtree: readonly string[]): boolean {
  return categoryIds.some((id) => subtree.includes(id));
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Busca categorías por cualquier parte de su ruta, sin tildes. */
export function searchCategories(
  options: readonly CategoryOption[],
  query: string,
): CategoryOption[] {
  const q = normalize(query.trim());
  if (!q) return [];
  return options.filter((o) => normalize(o.label).includes(q));
}
