import type { CatalogProduct } from '@/catalog';
import type { CartProduct } from './cart-line';

/** Datos del carrito a partir de un producto del catálogo o de la ficha. */
export function toCartProduct(
  product: Pick<CatalogProduct, 'id' | 'sku' | 'name' | 'price' | 'taxRate' | 'imageUrl'>,
): CartProduct {
  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    price: product.price,
    taxRate: product.taxRate,
    imageUrl: product.imageUrl,
  };
}
