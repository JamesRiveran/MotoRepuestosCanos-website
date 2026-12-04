import { describe, expect, it } from 'vitest';
import { isValidQuantity, MAX_QUANTITY, parseQuantityInput } from './quantity';

describe('cantidades (RN-06)', () => {
  it('acepta enteros positivos hasta el máximo', () => {
    expect(isValidQuantity(1)).toBe(true);
    expect(isValidQuantity(MAX_QUANTITY)).toBe(true);
  });

  it.each([0, -1, 1.5, MAX_QUANTITY + 1, Number.NaN, Infinity])('rechaza %s', (value) => {
    expect(isValidQuantity(value)).toBe(false);
  });

  it('lee lo escrito por el cliente', () => {
    expect(parseQuantityInput(' 12 ')).toBe(12);
    expect(parseQuantityInput('5000')).toBe(MAX_QUANTITY);
    for (const text of ['', '0', '-2', '1.5', '1,5', 'dos', '1e3']) {
      expect(parseQuantityInput(text)).toBeNull();
    }
  });
});
