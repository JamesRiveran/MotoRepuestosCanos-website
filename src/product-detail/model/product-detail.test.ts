import { describe, expect, it } from 'vitest';
import { displayDescription, isProductId } from './product-detail';

describe('ficha del producto', () => {
  it('solo consulta ids con forma de uuid', () => {
    expect(isProductId('3f1c2a4e-9b7d-4c1e-8a2b-1234567890ab')).toBe(true);
    expect(isProductId('10458')).toBe(false);
    expect(isProductId(undefined)).toBe(false);
  });

  it('una descripción vacía cuenta como no registrada', () => {
    expect(displayDescription('  Bujía NGK  ')).toBe('Bujía NGK');
    expect(displayDescription('   ')).toBeNull();
    expect(displayDescription(null)).toBeNull();
  });
});
