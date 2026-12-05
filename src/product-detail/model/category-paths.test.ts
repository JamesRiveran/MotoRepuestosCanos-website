import { describe, expect, it } from 'vitest';
import type { CategoryNode } from '@/catalog';
import { otherCategories, primaryCategoryPath } from './category-paths';

const node = (slug: string, name: string): CategoryNode => ({
  id: slug,
  slug,
  name,
  parentId: null,
  sortOrder: 0,
  children: [],
});

const electrico = node('electrico', 'Eléctrico');
const encendido = node('encendido', 'Encendido');
const motor = node('motor', 'Motor');
const accesorios = node('accesorios', 'Accesorios');

describe('categorías de la ficha', () => {
  it('la principal es la más específica', () => {
    expect(primaryCategoryPath([[motor], [electrico, encendido]])).toEqual([electrico, encendido]);
  });

  it('si empatan, la primera por nombre; sin categorías, vacía', () => {
    expect(primaryCategoryPath([[motor], [accesorios]])).toEqual([accesorios]);
    expect(primaryCategoryPath([[], []])).toEqual([]);
  });

  it('las demás no repiten la principal ni sus secciones', () => {
    const paths = [[electrico, encendido], [electrico], [motor], [motor]];
    expect(otherCategories(paths, [electrico, encendido])).toEqual([motor]);
  });
});
