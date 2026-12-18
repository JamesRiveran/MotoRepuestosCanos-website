// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { IMAGE_CACHE_CONTROL, planMigration, thumbnailPath, verifyPublished } from './plan.ts';

const P1 = '0b7c6a1e-1111-4222-8333-944455556666';
const P2 = '1b7c6a1e-1111-4222-8333-944455556666';
const F1 = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

describe('planMigration', () => {
  it('copia cada foto con la misma ruta y su miniatura -400', () => {
    const { photos, invalid } = planMigration([
      { id: P1, image_path: `products/${P1}/${F1}.webp` },
      { id: P2, image_path: null },
    ]);
    expect(invalid).toEqual([]);
    expect(photos).toEqual([
      {
        productIds: [P1],
        path: `products/${P1}/${F1}.webp`,
        thumbPath: `products/${P1}/${F1}-400.webp`,
        contentType: 'image/webp',
      },
    ]);
  });

  it('una ruta compartida se copia una vez; una que no cumple la regla del Worker se informa', () => {
    const shared = `products/${P1}/${F1}.png`;
    const { photos, invalid } = planMigration([
      { id: P1, image_path: shared },
      { id: P2, image_path: shared },
      { id: P2, image_path: 'otra/carpeta/foto.webp' },
    ]);
    expect(photos).toHaveLength(1);
    expect(photos[0]).toMatchObject({ productIds: [P1, P2], contentType: 'image/png' });
    expect(invalid).toEqual([
      { productId: P2, path: 'otra/carpeta/foto.webp', reason: expect.any(String) },
    ]);
  });

  it('el punto de la extensión es literal (no «cualquier carácter»)', () => {
    const { photos, invalid } = planMigration([
      { id: P1, image_path: `products/${P1}/${F1}Xwebp` },
    ]);
    expect(photos).toEqual([]);
    expect(invalid).toHaveLength(1);
  });

  it('thumbnailPath pone -400 antes de la extensión', () => {
    expect(thumbnailPath('products/a/b.jpg')).toBe('products/a/b-400.jpg');
  });
});

describe('verifyPublished', () => {
  const expected = { sha256: 'abc', contentType: 'image/webp' };
  const ok = {
    status: 200,
    contentType: 'image/webp',
    cacheControl: IMAGE_CACHE_CONTROL,
    sha256: 'abc',
  };

  it('bien: sin problemas', () => {
    expect(verifyPublished(expected, ok)).toEqual([]);
  });

  it('informa estado, tipo, caché y bytes distintos', () => {
    expect(verifyPublished(expected, { ...ok, status: 404 })).toEqual(['HTTP 404']);
    expect(
      verifyPublished(expected, {
        ...ok,
        contentType: 'application/octet-stream',
        cacheControl: null,
        sha256: 'otro',
      }),
    ).toHaveLength(3);
  });
});
