import { describe, expect, it } from 'vitest';
import { PRODUCT_DETAIL_COLUMNS, productDetailQuery } from './product-query';

describe('consulta de la ficha', () => {
  it('pide solo columnas públicas: nunca stock ni stock_status', () => {
    expect(PRODUCT_DETAIL_COLUMNS).not.toMatch(/stock/i);
    expect(productDetailQuery('x')).not.toMatch(/stock/i);
  });

  it('arma los mismos filtros que la consulta del cliente: id y publicado', () => {
    expect(productDetailQuery('abc')).toBe(
      'select=id,sku,name,price,tax_rate,description,image_path,size,colors,product_categories(categories(slug)),product_tags(tags(name))&id=eq.abc&is_active=eq.true',
    );
  });
});
