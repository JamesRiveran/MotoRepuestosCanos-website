import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { env } from '@/shared/config';
import {
  addItem,
  CART_STORAGE_KEY,
  removeItem,
  sanitizeStoredLines,
  updateQuantity,
  type CartLine,
  type CartProduct,
} from '../model';

type CartState = {
  lines: CartLine[];
  add: (product: CartProduct, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  /** Reemplaza las líneas (p. ej. con los datos vigentes tras revalidar). Se vuelven a validar. */
  replace: (lines: CartLine[]) => void;
};

/**
 * Carrito de cotización (RF-11 a RF-15). Persiste en localStorage del dispositivo; las reglas viven
 * en model/ y aquí solo se guardan. Lo leído se valida: datos viejos o dañados no rompen el sitio.
 */
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (product, quantity) =>
        set((state) => ({ lines: addItem(state.lines, product, quantity) })),
      setQuantity: (productId, quantity) =>
        set((state) => ({ lines: updateQuantity(state.lines, productId, quantity) })),
      remove: (productId) => set((state) => ({ lines: removeItem(state.lines, productId) })),
      clear: () => set({ lines: [] }),
      replace: (lines) => set({ lines: sanitizeStoredLines(lines) }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({ lines: state.lines }),
      merge: (persisted, current) => ({
        ...current,
        lines: sanitizeStoredLines(
          (persisted as { lines?: unknown } | undefined)?.lines,
          env.imagesBaseUrl,
        ),
      }),
    },
  ),
);

// Otra pestaña cambió el carrito: se vuelve a leer para no sobrescribirlo con datos viejos
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === CART_STORAGE_KEY) void useCartStore.persist.rehydrate();
  });
}
