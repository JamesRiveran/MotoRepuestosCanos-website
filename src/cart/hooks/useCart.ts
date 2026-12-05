import { useCartStore } from '../store';
import { unitCount } from '../model';

/** Líneas del carrito. */
export function useCartLines() {
  return useCartStore((state) => state.lines);
}

/** Reemplaza las líneas del carrito (revalidación antes de WhatsApp, fase 4). */
export function useReplaceCartLines() {
  return useCartStore((state) => state.replace);
}

/** Unidades en el carrito, para el contador del encabezado. */
export function useCartCount() {
  return useCartStore((state) => unitCount(state.lines));
}
