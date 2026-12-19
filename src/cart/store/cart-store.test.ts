import { beforeEach, describe, expect, it } from 'vitest';
import { CART_STORAGE_KEY, type CartProduct } from '../model';
import { useCartStore } from './cart-store';

const bujia: CartProduct = {
  productId: 'p1',
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  price: 2475,
  taxRate: 13,
  imageUrl: 'https://test.supabase.co/img.webp',
};

const stored = () => JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? 'null');

describe('useCartStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useCartStore.setState({ lines: [] });
  });

  it('guarda en localStorage con la clave versionada id, SKU, nombre, precio e imagen', () => {
    useCartStore.getState().add(bujia, 2);
    expect(stored()).toEqual({ state: { lines: [{ ...bujia, quantity: 2 }] }, version: 1 });
  });

  it('modifica, quita y vacía', () => {
    const cart = useCartStore.getState();
    cart.add(bujia);
    cart.setQuantity('p1', 4);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(4);
    cart.remove('p1');
    expect(useCartStore.getState().lines).toEqual([]);
    cart.add(bujia);
    cart.clear();
    expect(stored().state.lines).toEqual([]);
  });

  it('recupera el carrito guardado al volver a abrir el sitio (RF-15)', async () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ state: { lines: [{ ...bujia, quantity: 3 }] }, version: 1 }),
    );
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().lines).toEqual([{ ...bujia, quantity: 3 }]);
  });

  it('ignora datos dañados en localStorage', async () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      '{"state":{"lines":[{"productId":1}]},"version":1}',
    );
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().lines).toEqual([]);

    window.localStorage.setItem(CART_STORAGE_KEY, 'no es JSON');
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('se actualiza cuando otra pestaña cambia el carrito', async () => {
    const value = JSON.stringify({ state: { lines: [{ ...bujia, quantity: 7 }] }, version: 1 });
    window.localStorage.setItem(CART_STORAGE_KEY, value);
    window.dispatchEvent(new StorageEvent('storage', { key: CART_STORAGE_KEY, newValue: value }));
    await Promise.resolve();
    await expect.poll(() => useCartStore.getState().lines[0]?.quantity).toBe(7);
  });

  it('reemplaza las líneas validándolas (revalidación)', () => {
    useCartStore.getState().add(bujia, 2);
    useCartStore.getState().replace([
      { ...bujia, price: 2600, quantity: 2 },
      { ...bujia, productId: 'p2', quantity: 0 },
    ]);
    expect(useCartStore.getState().lines).toEqual([{ ...bujia, price: 2600, quantity: 2 }]);
  });
});
