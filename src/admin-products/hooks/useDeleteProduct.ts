import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/shared/ui';
import { adminErrorMessage, type AdminProduct } from '../model';
import { deleteProduct } from '../services';
import { invalidateProductQueries } from './invalidate-products';

/** Retira un producto (RF-26) y avisa con honestidad si la foto no se pudo borrar. */
export function useDeleteProduct() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (product: Pick<AdminProduct, 'id' | 'imagePath'>) =>
      deleteProduct(product.id, product.imagePath),
    onSuccess: ({ imageRemoved }) =>
      showToast({
        tone: 'success',
        message: imageRemoved
          ? 'Producto eliminado.'
          : 'Producto eliminado. Su foto no se pudo borrar del almacenamiento (no se muestra en ningún lado).',
      }),
    onError: (error) => showToast({ message: adminErrorMessage(error), tone: 'error' }),
    onSettled: () => invalidateProductQueries(queryClient),
  });
}
