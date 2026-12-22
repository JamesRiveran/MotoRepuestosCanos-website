import { describe, expect, it } from 'vitest';
import { catalogBackDestination } from './catalog-back';
import { EMPTY_FILTERS, type CatalogFilters } from './catalog-filters';
import type { CategoryNode } from './category-tree';

const node = (slug: string, name: string): CategoryNode => ({
  id: slug,
  slug,
  name,
  parentId: null,
  sortOrder: 0,
  children: [],
});
const motor = node('motor', 'Motor');
const encendido = node('encendido', 'Encendido');
const bujias = node('bujias', 'Bujías');
const filters = (partial: Partial<CatalogFilters> = {}): CatalogFilters => ({
  ...EMPTY_FILTERS,
  ...partial,
});

describe('catalogBackDestination', () => {
  it('una subcategoría vuelve a su categoría', () => {
    expect(catalogBackDestination(filters({ cat: 'bujias' }), [motor, encendido, bujias])).toEqual({
      name: 'Encendido',
      to: '/productos?cat=encendido',
    });
  });

  it('una categoría vuelve a su sección', () => {
    expect(catalogBackDestination(filters({ cat: 'encendido' }), [motor, encendido])).toEqual({
      name: 'Motor',
      to: '/productos?cat=motor',
    });
  });

  it('una sección vuelve a Productos', () => {
    expect(catalogBackDestination(filters({ cat: 'motor' }), [motor])).toEqual({
      name: 'Productos',
      to: '/productos',
    });
  });

  it('con otros filtros en una categoría sube un nivel sin ellos', () => {
    const narrowed = filters({ cat: 'encendido', tags: ['honda'], q: 'ngk', page: 3 });
    expect(catalogBackDestination(narrowed, [motor, encendido])).toEqual({
      name: 'Motor',
      to: '/productos?cat=motor',
    });
  });

  it('búsqueda, filtros, orden o página sin categoría: vuelve a Productos sin nada', () => {
    for (const partial of [
      { q: 'bujía' },
      { tags: ['honda'] },
      { sizes: ['M'] },
      { colors: ['negro'] },
      { sort: 'precio-asc' as const },
      { page: 2 },
    ]) {
      expect(catalogBackDestination(filters(partial), [])).toEqual({
        name: 'Productos',
        to: '/productos',
      });
    }
  });

  it('mientras carga el árbol de categorías, va a Productos', () => {
    expect(catalogBackDestination(filters({ cat: 'bujias' }), [])).toEqual({
      name: 'Productos',
      to: '/productos',
    });
  });

  it('el catálogo completo vuelve al inicio (null)', () => {
    expect(catalogBackDestination(filters(), [])).toBeNull();
  });
});
