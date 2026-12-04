import { describe, expect, it } from 'vitest';
import {
  buildCategoryTree,
  findCategoryPath,
  isWithinHelmets,
  type Category,
} from './category-tree';

const category = (
  id: string,
  name: string,
  parentId: string | null,
  sortOrder: number,
): Category => ({ id, slug: id, name, parentId, sortOrder });

const flat: Category[] = [
  category('transmision--cadenas', 'Cadenas', 'transmision', 10),
  category('chasis', 'Chasis', null, 3),
  category('motor', 'Motor', null, 1),
  category('transmision', 'Transmisión', 'motor', 20),
  category('motor--ciguenal', 'Cigüeñal y bielas', 'motor', 20),
  category('motor--filtros', 'Filtros', 'motor', 60),
  category('cascos', 'Cascos', null, 4),
  category('cascos--cross', 'Cross', 'cascos', 1),
  category('huerfana', 'Huérfana', 'no-existe', 9),
];

describe('buildCategoryTree', () => {
  const tree = buildCategoryTree(flat);

  it('ordena las secciones por sort_order', () => {
    expect(tree.map((n) => n.slug)).toEqual(['motor', 'chasis', 'cascos', 'huerfana']);
  });

  it('anida hasta tres niveles y desempata por nombre', () => {
    const motor = tree[0]!;
    expect(motor.children.map((n) => n.name)).toEqual([
      'Cigüeñal y bielas',
      'Transmisión',
      'Filtros',
    ]);
    expect(motor.children[1]!.children.map((n) => n.slug)).toEqual(['transmision--cadenas']);
  });
});

describe('findCategoryPath', () => {
  const tree = buildCategoryTree(flat);

  it('devuelve la ruta desde la sección', () => {
    expect(findCategoryPath(tree, 'transmision--cadenas').map((n) => n.name)).toEqual([
      'Motor',
      'Transmisión',
      'Cadenas',
    ]);
  });

  it('devuelve una lista vacía si el slug no existe', () => {
    expect(findCategoryPath(tree, 'nada')).toEqual([]);
  });

  it('reconoce cuándo se está dentro de Cascos', () => {
    expect(isWithinHelmets(findCategoryPath(tree, 'cascos--cross'))).toBe(true);
    expect(isWithinHelmets(findCategoryPath(tree, 'motor'))).toBe(false);
  });
});
