import { describe, expect, it } from 'vitest';
import { env } from '@/shared/config';
import { getProductImageUrl } from './get-product-image-url';

describe('getProductImageUrl', () => {
  const base = env.imagesBaseUrl;

  it('sin foto devuelve null (se muestra la imagen genérica)', () => {
    expect(getProductImageUrl(null)).toBeNull();
    expect(getProductImageUrl('')).toBeNull();
  });

  it('arma la URL con la base de las fotos (VITE_IMAGES_BASE_URL) y la misma ruta', () => {
    expect(base).toBe('https://img.test.com/');
    expect(getProductImageUrl('products/p1/a.webp')).toBe(`${base}products/p1/a.webp`);
    expect(getProductImageUrl('/products/p1/a.webp')).toBe(`${base}products/p1/a.webp`);
  });

  it('codifica espacios y tildes como encodeURI', () => {
    expect(getProductImageUrl('products/p1/foto ñ.webp')).toBe(
      `${base}products/p1/foto%20%C3%B1.webp`,
    );
  });
});
