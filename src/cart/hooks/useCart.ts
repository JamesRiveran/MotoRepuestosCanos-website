import { useCartStore } from '../store';
import { unitCount } from '../model';

/** Líneas del carrito. */
export function useCartLines() {
  return useCartStore((state) => state.lines);
}

/** Unidades en el carrito, para el contador del encabezado. */
export function useCartCount() {
  return useCartStore((state) => unitCount(state.lines));
}
