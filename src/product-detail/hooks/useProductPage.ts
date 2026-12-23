import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { toCartProduct, useAddToCart } from '@/cart';
import { catalogHref, findCategoryPath, useCategoryTree } from '@/catalog';
import { backTo, CATALOG_BACK, useBackFallback } from '@/shared/layout';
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

  // «Volver» de quien entró directo (RF-52): la categoría principal, la misma de las migas de pan;
  // sin categoría, Productos (se declara siempre: la ruta espera a la página). Mientras el producto o sus categorías cargan, el
  // destino todavía no se sabe (`isPending` con un id válido: `isLoading` es falso en el primer cuadro, antes de que salga la consulta, y el botón parpadeaba; con un id inválido no se consulta y no espera): antes decía «Volver a Productos» y luego cambiaba (WebKit, 22-dic)
  const leaf = primaryPath.at(-1);
  const categoryPending = tree.isPending && (product?.categorySlugs.length ?? 0) > 0;
  useBackFallback(
    (isProductId(id) && query.isPending) || categoryPending
      ? 'pending'
      : leaf
        ? backTo(leaf.name, catalogHref({ cat: leaf.slug }))
        : CATALOG_BACK,
  );

  const notFound = !isProductId(id) || (query.isSuccess && product === null);

  return {
    product,
    description: displayDescription(product?.description ?? null),
    primaryPath,
    otherCategories: others,
    // Las categorías llegan después del producto: mientras tanto la ficha guarda el lugar del
    // antetítulo para que nada se mueva (un toque en «Consultar por WhatsApp» se perdía)
    categoryPending,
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
