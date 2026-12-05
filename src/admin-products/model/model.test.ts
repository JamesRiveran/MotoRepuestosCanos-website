import { describe, expect, it } from 'vitest';
import type { CategoryNode } from '@/catalog';
import {
  checkImage,
  EMPTY_PRODUCT_FORM,
  flattenCategories,
  formatStock,
  hasActiveFilters,
  imageStoragePath,
  isInSubtree,
  parseDecimal,
  parseListParams,
  savedMessage,
  productFormSchema,
  searchCategories,
  stockLevel,
  subtreeIds,
  toSaveInput,
  toSearchParams,
  type ProductFormValues,
} from '.';

const node = (
  id: string,
  slug: string,
  name: string,
  children: CategoryNode[] = [],
): CategoryNode => ({
  id,
  slug,
  name,
  parentId: null,
  sortOrder: 0,
  children,
});

const tree: CategoryNode[] = [
  node('e', 'electrico', 'Sistema eléctrico', [node('e1', 'encendido', 'Encendido')]),
  node('c', 'cascos', 'Cascos', [node('c1', 'cascos-cross', 'Cross')]),
];

describe('parseDecimal', () => {
  it.each([
    ['2475', 2, 2475],
    ['1,5', 3, 1.5],
    ['-2', 3, -2],
    [' 0.125 ', 3, 0.125],
  ])('«%s» → %s', (text, decimals, expected) => {
    expect(parseDecimal(text, decimals)).toBe(expected);
  });

  it.each(['', 'abc', '1.234,5', '1,2345', '--1', '1e3'])('rechaza «%s»', (text) => {
    expect(parseDecimal(text, 3)).toBeNull();
  });
});

describe('filtros del listado en la URL', () => {
  it('lee y escribe solo lo que difiere de lo predeterminado', () => {
    const params = parseListParams(
      new URLSearchParams(
        'q=bujia&cat=electrico&estado=ocultos&stock=negativo&orden=nombre&pagina=3',
      ),
    );
    expect(params).toEqual({
      q: 'bujia',
      category: 'electrico',
      visibility: 'ocultos',
      stock: 'negativo',
      sort: 'nombre',
      page: 3,
    });
    expect(toSearchParams(params).toString()).toBe(
      'q=bujia&cat=electrico&estado=ocultos&stock=negativo&orden=nombre&pagina=3',
    );
    expect(hasActiveFilters(params)).toBe(true);
  });

  it('ignora valores desconocidos', () => {
    const params = parseListParams(new URLSearchParams('estado=raro&pagina=-1&orden=x'));
    expect(params.visibility).toBe('todos');
    expect(params.page).toBe(1);
    expect(params.sort).toBe('recientes');
    expect(toSearchParams(params).toString()).toBe('');
    expect(hasActiveFilters(params)).toBe(false);
  });
});

describe('existencias', () => {
  it('clasifica y formatea con coma decimal', () => {
    expect(stockLevel(-1.5)).toBe('negative');
    expect(stockLevel(0)).toBe('zero');
    expect(stockLevel(3)).toBe('positive');
    expect(formatStock(-1.5)).toBe('-1,5');
    expect(formatStock(12)).toBe('12');
  });
});

describe('formulario de producto', () => {
  const valid: ProductFormValues = {
    ...EMPTY_PRODUCT_FORM,
    sku: '10458',
    name: 'Bujía NGK CR7HSA',
    price: '2475',
    stock: '-1,5',
    categoryIds: ['e1'],
  };

  it('acepta stock decimal o negativo y descripción vacía', () => {
    expect(productFormSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    [{ sku: ' ' }, 'sku', 'Escribe el SKU.'],
    [{ price: '0' }, 'price', 'El precio debe ser mayor que ₡0.'],
    [{ price: 'dos mil' }, 'price', 'Escribe un número, por ejemplo 2475.'],
    [{ stock: '' }, 'stock', 'Escribe el stock (puede ser 0, decimal o negativo).'],
    [{ categoryIds: [] }, 'categoryIds', 'Elige al menos una categoría.'],
  ])('%o → error en %s', (patch, path, message) => {
    const result = productFormSchema.safeParse({ ...valid, ...patch });
    expect(result.success).toBe(false);
    expect(result.error?.issues.find((i) => i.path[0] === path)?.message).toBe(message);
  });

  it('prepara los datos: stock absoluto, sin descripción vacía; talla y colores solo en cascos', () => {
    const values = { ...valid, description: '  ', size: 'M', colors: ['Negro'] };
    expect(toSaveInput('id-1', values, { isHelmet: false, imagePath: null })).toEqual({
      id: 'id-1',
      sku: '10458',
      name: 'Bujía NGK CR7HSA',
      description: null,
      price: 2475,
      stock: -1.5,
      isActive: false,
      size: null,
      colors: [],
      imagePath: null,
      categoryIds: ['e1'],
      tags: [],
    });
    const helmet = toSaveInput('id-1', values, { isHelmet: true, imagePath: 'products/a.webp' });
    expect(helmet).toMatchObject({ size: 'M', colors: ['Negro'], imagePath: 'products/a.webp' });
  });
});

describe('categorías', () => {
  it('aplana el árbol con su ruta legible', () => {
    expect(flattenCategories(tree).map((o) => o.label)).toEqual([
      'Sistema eléctrico',
      'Sistema eléctrico › Encendido',
      'Cascos',
      'Cascos › Cross',
    ]);
  });

  it('busca sin tildes por cualquier parte de la ruta', () => {
    expect(searchCategories(flattenCategories(tree), 'electrico enc').length).toBe(0);
    expect(searchCategories(flattenCategories(tree), 'ELECTRICO').map((o) => o.id)).toEqual([
      'e',
      'e1',
    ]);
  });

  it('subcategorías de Cascos y pertenencia', () => {
    const helmets = subtreeIds(tree, 'cascos');
    expect(helmets).toEqual(['c', 'c1']);
    expect(isInSubtree(['e1', 'c1'], helmets)).toBe(true);
    expect(isInSubtree(['e1'], helmets)).toBe(false);
    expect(subtreeIds(tree, 'no-existe')).toEqual([]);
  });
});

describe('foto', () => {
  it('acepta JPG, PNG y WebP; si pasa de 2 MB pide comprimir', () => {
    expect(checkImage({ type: 'image/png', size: 1000 })).toEqual({
      ok: true,
      needsCompression: false,
    });
    expect(checkImage({ type: 'image/jpeg', size: 3 * 1024 * 1024 })).toEqual({
      ok: true,
      needsCompression: true,
    });
    expect(checkImage({ type: 'image/gif', size: 10 })).toEqual({
      ok: false,
      message: 'Usa una foto JPG, PNG o WebP.',
    });
  });

  it('guarda cada foto con un nombre nuevo dentro de la carpeta del producto', () => {
    expect(imageStoragePath('p1', 'f1', 'image/jpeg')).toBe('products/p1/f1.jpg');
  });
});

describe('mensaje al guardar', () => {
  it('dice siempre si quedó publicado u oculto', () => {
    expect(savedMessage({ isNew: true, isActive: false, oldImageRemoved: true })).toBe(
      'Producto creado y oculto: no aparece en el catálogo hasta que lo publiques.',
    );
    expect(savedMessage({ isNew: false, isActive: true, oldImageRemoved: true })).toBe(
      'Cambios guardados. El producto está publicado en el catálogo.',
    );
    expect(savedMessage({ isNew: false, isActive: false, oldImageRemoved: false })).toMatch(
      /^Cambios guardados\. El producto está oculto: no aparece en el catálogo\. La foto anterior no se pudo borrar/,
    );
  });
});
