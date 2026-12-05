import type { CatalogProduct } from '@/catalog';
import { AddToCartIconButton } from '../components/AddToCartIconButton/AddToCartIconButton';
import { useAddToCart } from '../hooks';
import { toCartProduct } from '../model';

/** Conector del botón «+» de la tarjeta: la app lo pasa al catálogo por `renderProductActions`. */
export function AddToCartButton({ product }: { product: CatalogProduct }) {
  const addToCart = useAddToCart();
  return (
    <AddToCartIconButton
      productName={product.name}
      onAdd={() => addToCart(toCartProduct(product))}
    />
  );
}
