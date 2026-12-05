import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { toCartProduct, useAddToCart } from '@/cart';
import { findCategoryPath, useCategoryTree } from '@/catalog';
import { displayDescription, isProductId, otherCategories, primaryCategoryPath } from '../model';
import { useProduct } from './useProduct';

/** Orquesta /productos/:id: ficha, categorías para las migas de pan y «Agregar al carrito». */
export function useProductPage() {
  const { id } = useParams();
  const query = useProduct(id);
  const tree = useCategoryTree();
  const addToCart = useAddToCart();
  // La cantidad elegida pertenece a este producto: al abrir otro vuelve a 1
  const [choice, setChoice] = useState({ id, quantity: 1 });
  const quantity = choice.id === id ? choice.quantity : 1;
  const setQuantity = (next: number) => setChoice({ id, quantity: next });

  const product = query.data ?? null;
  const { primaryPath, others } = useMemo(() => {
    const paths = (product?.categorySlugs ?? []).map((slug) =>
      findCategoryPath(tree.data ?? [], slug),
    );
    const primary = primaryCategoryPath(paths);
    return { primaryPath: primary, others: otherCategories(paths, primary) };
  }, [product, tree.data]);

  const notFound = !isProductId(id) || (query.isSuccess && product === null);

  return {
    product,
    description: displayDescription(product?.description ?? null),
    primaryPath,
    otherCategories: others,
    status: notFound
      ? ('not-found' as const)
      : query.isPending
        ? ('loading' as const)
        : query.isError
          ? ('error' as const)
          : ('ready' as const),
    retry: () => void query.refetch(),
    isRetrying: query.isFetching,
    quantity,
    setQuantity,
    addToCart: () => {
      if (product) addToCart(toCartProduct(product), quantity);
    },
  };
}
