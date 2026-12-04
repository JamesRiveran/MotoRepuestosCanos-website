import { describe, expect, it } from 'vitest';
import {
  catalogHref,
  applicableFilters,
  clearFilters,
  EMPTY_FILTERS,
  filtersToSearchParams,
  hasActiveFilters,
  parseFilters,
  toggleValue,
  updateFilters,
  withCategory,
} from './catalog-filters';

const parse = (search: string) => parseFilters(new URLSearchParams(search));

describe('parseFilters', () => {
  it('sin parámetros devuelve los valores por defecto', () => {
    expect(parse('')).toEqual(EMPTY_FILTERS);
  });

  it('lee todos los filtros, incluidos los repetidos', () => {
    expect(
      parse('q=bateria&cat=cascos&orden=precio-asc&talla=S&talla=M&color=Negro&marca=LS2&pagina=3'),
    ).toEqual({
      q: 'bateria',
      cat: 'cascos',
      sort: 'precio-asc',
      sizes: ['S', 'M'],
      colors: ['Negro'],
      tags: ['LS2'],
      page: 3,
    });
  });

  it('ignora un orden desconocido, páginas inválidas y valores repetidos o vacíos', () => {
    const filters = parse('orden=barato&pagina=-2&talla=S&talla=S&talla=');
    expect(filters.sort).toBe('recientes');
    expect(filters.page).toBe(1);
    expect(filters.sizes).toEqual(['S']);
    expect(parse('pagina=abc').page).toBe(1);
  });
});

describe('filtersToSearchParams', () => {
  it('omite los valores por defecto', () => {
    expect(filtersToSearchParams(EMPTY_FILTERS).toString()).toBe('');
  });

  it('es el inverso de parseFilters', () => {
    const search = 'q=freno&cat=frenos&orden=nombre&talla=L&color=Rojo&marca=VINI&pagina=2';
    expect(parse(filtersToSearchParams(parse(search)).toString())).toEqual(parse(search));
  });
});

describe('cambios de filtro', () => {
  const onPage3 = { ...EMPTY_FILTERS, q: 'casco', page: 3 };

  it('cualquier cambio vuelve a la página 1', () => {
    expect(updateFilters(onPage3, { sort: 'nombre' }).page).toBe(1);
  });

  it('cambiar de categoría quita talla y color pero conserva búsqueda y marca', () => {
    const filters = { ...onPage3, cat: 'cascos', sizes: ['S'], colors: ['Negro'], tags: ['LS2'] };
    expect(withCategory(filters, 'motor')).toEqual({
      ...EMPTY_FILTERS,
      q: 'casco',
      cat: 'motor',
      tags: ['LS2'],
    });
  });

  it('toggleValue agrega y quita un valor', () => {
    const withS = toggleValue(EMPTY_FILTERS, 'sizes', 'S');
    expect(withS.sizes).toEqual(['S']);
    expect(toggleValue(withS, 'sizes', 'S').sizes).toEqual([]);
  });

  it('clearFilters limpia todo menos el orden', () => {
    const filters = { ...onPage3, sort: 'precio-desc' as const, tags: ['NGK'] };
    expect(clearFilters(filters)).toEqual({ ...EMPTY_FILTERS, sort: 'precio-desc' });
  });

  it('hasActiveFilters no cuenta el orden ni la página', () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, sort: 'nombre', page: 2 })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, colors: ['Azul'] })).toBe(true);
  });
});

describe('applicableFilters (talla y color solo en Cascos, v2.1)', () => {
  const withSize = {
    ...EMPTY_FILTERS,
    cat: 'motor',
    sizes: ['S'],
    colors: ['Negro'],
    tags: ['VINI'],
  };

  it('fuera de Cascos quita talla y color y conserva lo demás', () => {
    expect(applicableFilters(withSize, false)).toEqual({
      ...EMPTY_FILTERS,
      cat: 'motor',
      tags: ['VINI'],
    });
  });

  it('dentro de Cascos los conserva', () => {
    expect(applicableFilters(withSize, true)).toBe(withSize);
  });
});

describe('catalogHref', () => {
  it('enlaza al catálogo con los filtros indicados', () => {
    expect(catalogHref()).toBe('/productos');
    expect(catalogHref({ cat: 'encendido' })).toBe('/productos?cat=encendido');
    expect(catalogHref({ tags: ['NGK'] })).toBe('/productos?marca=NGK');
  });
});
