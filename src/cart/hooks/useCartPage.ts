import { formatCartCount, total } from '../model';
import { useCartStore } from '../store';

/** Orquesta /carrito: líneas, totales y acciones (RF-12 a RF-14, RF-16). */
export function useCartPage() {
  const lines = useCartStore((state) => state.lines);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);

  return {
    lines,
    isEmpty: lines.length === 0,
    total: total(lines),
    countLabel: formatCartCount(lines),
    actions: { setQuantity, remove },
  };
}
