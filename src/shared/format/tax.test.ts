import { describe, expect, it } from 'vitest';
import { customerTaxNote, isTaxExempt } from './tax';

describe('indicación de IVA', () => {
  it('tarifa 0: exento y sin nota para el cliente (v2.21)', () => {
    expect(isTaxExempt(0)).toBe(true);
    expect(customerTaxNote(0)).toBeNull();
  });

  it.each([13, 10, 4, 1, 0.5])('tarifa %s: IVA incluido', (rate) => {
    expect(isTaxExempt(rate)).toBe(false);
    expect(customerTaxNote(rate)).toBe('IVA incluido');
  });
});
