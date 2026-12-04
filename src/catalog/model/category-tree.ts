/** Categoría plana, tal como viene de la base. */
export type Category = {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
};

/** Nodo del árbol: secciones → categorías → subcategorías (RF-03, RF-39). */
export type CategoryNode = Category & { children: CategoryNode[] };

/** Slug de la categoría principal de cascos (RF-40). */
export const HELMETS_SLUG = 'cascos';

function compareCategories(a: Category, b: Category): number {
  return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es');
}

/** Arma el árbol ordenado. Una categoría cuyo padre no existe se trata como sección. */
export function buildCategoryTree(categories: readonly Category[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>();
  for (const category of categories) nodes.set(category.id, { ...category, children: [] });

  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    (parent ? parent.children : roots).push(node);
  }

  const sortDeep = (list: CategoryNode[]) => {
    list.sort(compareCategories);
    list.forEach((node) => sortDeep(node.children));
  };
  sortDeep(roots);
  return roots;
}

/** Ruta desde la sección hasta la categoría indicada (para migas de pan). Vacía si no existe. */
export function findCategoryPath(tree: readonly CategoryNode[], slug: string): CategoryNode[] {
  for (const node of tree) {
    if (node.slug === slug) return [node];
    const rest = findCategoryPath(node.children, slug);
    if (rest.length > 0) return [node, ...rest];
  }
  return [];
}

/** ¿La categoría está dentro de Cascos (o es Cascos)? */
export function isWithinHelmets(path: readonly CategoryNode[]): boolean {
  return path[0]?.slug === HELMETS_SLUG;
}
