import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { useToast } from '@/shared/ui';
import type { CartProduct } from '../model';
import { useCartStore } from '../store';

/** Agrega al carrito y avisa con un acceso a /carrito (RF-11). */
export function useAddToCart() {
  const add = useCartStore((state) => state.add);
  const { showToast } = useToast();
  const navigate = useNavigate();

  return useCallback(
    (product: CartProduct, quantity = 1) => {
      add(product, quantity);
      showToast({
        message: 'Agregado al carrito',
        tone: 'success',
        key: 'cart-added',
        action: { label: 'Ver carrito', onClick: () => void navigate(routes.cart) },
      });
    },
    [add, showToast, navigate],
  );
}
