import { describe, expect, it } from 'vitest';
import { FINAL_PRICE_CASES } from './final-price-cases';
import { finalPrice } from './final-price';

describe('finalPrice (vista previa del panel, misma fórmula que la base)', () => {
  it.each(FINAL_PRICE_CASES)(
    '$base con tarifa $rate → ₡$final ($note)',
    ({ base, rate, final }) => {
      expect(finalPrice(base, rate)).toBe(final);
    },
  );

  it('no se equivoca en los .5 donde la coma flotante falla', () => {
    expect(Math.round(50 * 1.13)).toBe(56);
    expect(finalPrice(50, 13)).toBe(57);
  });

  it('devuelve null con datos fuera de rango', () => {
    expect(finalPrice(-1, 13)).toBeNull();
    expect(finalPrice(100, -1)).toBeNull();
    expect(finalPrice(100, 100.01)).toBeNull();
    expect(finalPrice(Number.NaN, 13)).toBeNull();
  });

  it('convierte de vuelta todos los precios de hoy (precio / 1,13 con 4 decimales)', () => {
    for (let price = 1; price <= 200_000; price++) {
      const base = Math.round((price / 1.13) * 10_000) / 10_000;
      if (finalPrice(base, 13) !== price) throw new Error(`₡${price} cambió`);
    }
  });
});
