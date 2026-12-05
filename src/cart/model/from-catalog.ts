import type { CatalogProduct } from '@/catalog';
import type { CartProduct } from './cart-line';

/** Datos del carrito a partir de un producto del catálogo o de la ficha. */
export function toCartProduct(
  product: Pick<CatalogProduct, 'id' | 'sku' | 'name' | 'price' | 'imageUrl' | 'stockStatus'>,
): CartProduct {
  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    price: product.price,
    imageUrl: product.imageUrl,
    stockStatus: product.stockStatus,
  };
}
