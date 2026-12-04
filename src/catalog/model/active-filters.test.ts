import { describe, expect, it } from 'vitest';
import { activeFilters } from './active-filters';
import { EMPTY_FILTERS } from './catalog-filters';

const names: Record<string, string> = { 'cascos--pisteros': 'Pisteros' };
const categoryName = (slug: string) => names[slug];

describe('activeFilters', () => {
  it('sin filtros no hay chips', () => {
    expect(activeFilters(EMPTY_FILTERS, categoryName)).toEqual([]);
  });

  it('muestra búsqueda, categoría, marca, talla y color en ese orden', () => {
    const filters = {
      ...EMPTY_FILTERS,
      q: 'ls2',
      cat: 'cascos--pisteros',
      tags: ['LS2'],
      sizes: ['S'],
      colors: ['Negro'],
      page: 2,
    };
    expect(activeFilters(filters, categoryName).map((chip) => chip.label)).toEqual([
      '«ls2»',
      'Pisteros',
      'LS2',
      'Talla S',
      'Negro',
    ]);
  });

  it('quitar un chip deja los demás y vuelve a la página 1', () => {
    const filters = { ...EMPTY_FILTERS, sizes: ['S', 'M'], page: 4 };
    const [first] = activeFilters(filters, categoryName);
    expect(first?.without).toEqual({ ...EMPTY_FILTERS, sizes: ['M'] });
  });

  it('quitar la categoría también quita talla y color', () => {
    const filters = { ...EMPTY_FILTERS, cat: 'cascos', sizes: ['S'], tags: ['LS2'] };
    const chip = activeFilters(filters, categoryName).find((c) => c.key === 'cat');
    expect(chip?.label).toBe('cascos');
    expect(chip?.without).toEqual({ ...EMPTY_FILTERS, tags: ['LS2'] });
  });
});
