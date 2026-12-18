import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ProductFormValues, toSaveInput } from '../model';
import {
  getAdminProduct,
  removeProductImage,
  saveProduct,
  searchTags,
  uploadProductImage,
} from '../services';
import { invalidateProductQueries } from './invalidate-products';
import { adminKeys } from './query-keys';
import type { PickedImage } from './useImagePicker';

export function useAdminProduct(id: string | undefined) {
  return useQuery({
    queryKey: adminKeys.product(id ?? ''),
    queryFn: () => getAdminProduct(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useTagSuggestions(query: string) {
  return useQuery({
    queryKey: adminKeys.tags(query),
    queryFn: () => searchTags(query),
    enabled: query.trim().length > 0,
    staleTime: 30_000,
  });
}

export type SaveProductInput = {
  /** Id del producto: el existente o uno nuevo generado al abrir el formulario. */
  id: string;
  values: ProductFormValues;
  isHelmet: boolean;
  /** Foto guardada hoy. */
  currentImagePath: string | null;
  /** Foto nueva elegida, o 'remove' para quitar la actual, o null para dejarla igual. */
  image: PickedImage | 'remove' | null;
};

/**
 * Guarda el producto: 1) sube la foto nueva, 2) guarda datos, categorías y etiquetas en una sola
 * transacción, 3) borra la foto anterior. Si el paso 2 falla, borra la foto recién subida.
 */
export function useSaveProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values, isHelmet, currentImagePath, image }: SaveProductInput) => {
      let imagePath = image === 'remove' ? null : currentImagePath;
      let uploaded: string | null = null;
      if (image && image !== 'remove') {
        uploaded = await uploadProductImage(id, image.blob, image.thumb);
        imagePath = uploaded;
      }
      try {
        await saveProduct(toSaveInput(id, values, { isHelmet, imagePath }));
      } catch (error) {
        if (uploaded) await removeProductImage(uploaded);
        throw error;
      }
      const oldImageRemoved =
        currentImagePath && currentImagePath !== imagePath
          ? await removeProductImage(currentImagePath)
          : true;
      return { id, oldImageRemoved };
    },
    onSettled: () => invalidateProductQueries(queryClient),
  });
}
