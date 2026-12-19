import { describe, expect, it } from 'vitest';
import { ADMIN_PRODUCT_COLUMNS } from './admin-products-query';

const columns = ADMIN_PRODUCT_COLUMNS.split(',').map((column) => column.trim());

describe('ADMIN_PRODUCT_COLUMNS', () => {
  it('pide el precio sin IVA, la tarifa y el precio final (v2.15)', () => {
    // Sin ellas el listado mostraba «NaN %» y el formulario cargaba el precio vacío.
    expect(columns).toEqual(expect.arrayContaining(['base_price', 'tax_rate', 'price']));
  });
});
