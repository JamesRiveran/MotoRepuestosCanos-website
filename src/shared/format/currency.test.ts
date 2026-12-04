import { describe, expect, it } from 'vitest';
import { formatColones } from './currency';

describe('formatColones', () => {
  it.each([
    [0, '₡0'],
    [950, '₡950'],
    [2475, '₡2.475'],
    [39975, '₡39.975'],
    [1250000, '₡1.250.000'],
    [2474.6, '₡2.475'],
    [-1500, '-₡1.500'],
  ])('%s → %s', (amount, expected) => {
    expect(formatColones(amount)).toBe(expected);
  });
});
