import { useState } from 'react';
import { useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { useToast } from '@/shared/ui';
import {
  formatBytes,
  savedMessage,
  type AdminProduct,
  type BackgroundOptions,
  type Crop,
  type ProductFormValues,
} from '../model';
import { useImagePicker } from './useImagePicker';
import { useSaveProduct, useTagSuggestions } from './useProductEditor';
import { useSkuMatches } from './useSkuMatches';

/**
 * Estado del formulario de producto: foto, SKU repetido, sugerencias y guardado. `canPhoto`
 * false (empleado sin «Subir y editar fotos»): la foto no se puede cambiar. `beforeLeaving` corre
 * justo antes de volver al listado después de guardar (deja pasar el aviso de cambios sin guardar).
 */
export function useProductEditorState(
  id: string,
  product: AdminProduct | null,
  currentImageUrl: string | null,
  canPhoto = true,
  beforeLeaving?: () => void,
) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const image = useImagePicker(canPhoto);
  const [removed, setRemoved] = useState(false);
  const [sku, setSku] = useState(product?.sku ?? '');
  const [tagQuery, setTagQuery] = useState('');
  const skuMatches = useSkuMatches(sku, id);
  const tags = useTagSuggestions(tagQuery);
  const save = useSaveProduct();

  const shownUrl = image.picked?.previewUrl ?? (removed ? null : currentImageUrl);
  const detail = image.picked
    ? `${image.picked.name} · ${formatBytes(image.picked.size)} (se sube al guardar)`
    : null;

  const submit = (values: ProductFormValues, isHelmet: boolean) =>
    save.mutate(
      {
        id,
        values,
        isHelmet,
        currentImagePath: product?.imagePath ?? null,
        image: image.picked ?? (removed ? 'remove' : null),
      },
      {
        onSuccess: ({ oldImageRemoved }) => {
          showToast({
            tone: 'success',
            message: savedMessage({
              isNew: product === null,
              isActive: values.isActive,
              oldImageRemoved,
            }),
          });
          beforeLeaving?.();
          navigate(routes.admin);
        },
      },
    );

  return {
    image: {
      url: shownUrl,
      detail,
      processing: image.processing,
      error: image.error,
      pick: (file: File) => void image.pick(file),
      /** Foto en el paso «Quitar fondo»; null fuera de ese paso. */
      original: image.original,
      backgroundError: image.backgroundError,
      keepBackground: image.keepBackground,
      applyBackground: (options: BackgroundOptions) => void image.applyBackground(options),
      /** Foto abierta para encuadrar; null si no se está encuadrando. */
      source: image.source,
      confirmCrop: (crop: Crop) => {
        setRemoved(false);
        void image.confirmCrop(crop);
      },
      cancelCrop: image.cancelCrop,
      /** Se eligió o se quitó una foto y aún no se guardó. */
      changed: image.picked !== null || removed,
      remove: () => {
        image.clear();
        setRemoved(true);
      },
    },
    skuMatches: skuMatches.data ?? [],
    setSku,
    tagSuggestions: tags.data ?? [],
    setTagQuery,
    submit,
    saving: save.isPending,
    saveError: save.error,
  };
}
