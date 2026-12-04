import { describe, expect, it } from 'vitest';
import { catalogHeading, formatProductCount } from './catalog-heading';
import { pageRange, totalPages } from './pagination';
import { isSortOption, sortToOrder } from './sort-options';
import { parseStockStatus, stockWarning } from './stock-status';

describe('advertencias de existencias (RF-32)', () => {
  it('stock 0 y negativo muestran su advertencia; disponible no', () => {
    expect(stockWarning('agotado')).toBe('Sin existencias, consulte disponibilidad');
    expect(stockWarning('posible_agotado')).toBe('Podría estar agotado');
    expect(stockWarning('disponible')).toBeNull();
  });

  it('un estado desconocido no inventa advertencias', () => {
    expect(parseStockStatus('otro')).toBe('disponible');
    expect(parseStockStatus(null)).toBe('disponible');
    expect(parseStockStatus('posible_agotado')).toBe('posible_agotado');
  });
});

describe('orden (RF-07 a RF-09)', () => {
  it('traduce cada opción a columna y dirección', () => {
    expect(sortToOrder('recientes')).toEqual({ column: 'created_at', ascending: false });
    expect(sortToOrder('precio-asc')).toEqual({ column: 'price', ascending: true });
    expect(sortToOrder('precio-desc')).toEqual({ column: 'price', ascending: false });
    expect(sortToOrder('nombre')).toEqual({ column: 'name', ascending: true });
  });

  it('valida los valores de la URL', () => {
    expect(isSortOption('nombre')).toBe(true);
    expect(isSortOption('precio')).toBe(false);
    expect(isSortOption(null)).toBe(false);
  });
});

describe('paginación', () => {
  it('calcula el rango inclusivo de filas', () => {
    expect(pageRange(1, 24)).toEqual({ from: 0, to: 23 });
    expect(pageRange(3, 24)).toEqual({ from: 48, to: 71 });
    expect(pageRange(0, 24)).toEqual({ from: 0, to: 23 });
  });

  it('cuenta las páginas, con al menos una', () => {
    expect(totalPages(0, 24)).toBe(1);
    expect(totalPages(24, 24)).toBe(1);
    expect(totalPages(25, 24)).toBe(2);
  });
});

describe('encabezado', () => {
  it('prioriza la búsqueda, luego la categoría', () => {
    expect(catalogHeading('carburador ybr', 'Motor')).toBe('Resultados para «carburador ybr»');
    expect(catalogHeading('', 'Motor')).toBe('Motor');
    expect(catalogHeading('', undefined)).toBe('Todos los productos');
  });

  it('cuenta productos en singular y plural, con separador de miles', () => {
    expect(formatProductCount(1)).toBe('1 producto');
    expect(formatProductCount(0)).toBe('0 productos');
    expect(formatProductCount(14600)).toBe('14.600 productos');
  });
});
