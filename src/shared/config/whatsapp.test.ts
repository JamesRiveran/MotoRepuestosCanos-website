import { describe, expect, it } from 'vitest';
import { whatsappUrl } from './whatsapp';

describe('whatsappUrl', () => {
  it('arma el enlace sin mensaje', () => {
    expect(whatsappUrl()).toBe('https://wa.me/50600000000');
  });

  it('codifica el mensaje', () => {
    expect(whatsappUrl('¡Hola! ₡2.475')).toBe(
      'https://wa.me/50600000000?text=%C2%A1Hola!%20%E2%82%A12.475',
    );
  });
});
