import { describe, expect, it } from 'vitest';
import { isTaxExempt, taxLabel } from './tax';

describe('indicación de IVA', () => {
  it('tarifa 0: exento', () => {
    expect(isTaxExempt(0)).toBe(true);
    expect(taxLabel(0)).toBe('Exento de IVA');
  });

  it.each([13, 10, 4, 1, 0.5])('tarifa %s: IVA incluido', (rate) => {
    expect(isTaxExempt(rate)).toBe(false);
    expect(taxLabel(rate)).toBe('IVA incluido');
  });
});
