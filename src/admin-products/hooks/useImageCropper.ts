import { useCallback, useMemo, useState } from 'react';
import {
  displayBox,
  initialCrop,
  MAX_ZOOM,
  minZoom,
  panBy,
  setShowWhole,
  ZOOM_STEP,
  zoomAt,
  zoomBy,
  zoomLabel,
  type Crop,
  type FramePoint,
  type ImageSize,
} from '../model';
import { useCropGestures } from './useCropGestures';

type Edit = { image: ImageSize; crop: Crop };

/**
 * Encuadre de la foto que se está por usar: guarda el recorte, lo cambia con los controles y los
 * gestos del marco, y arma el texto con que se anuncia el zoom. Empieza de nuevo con cada foto.
 */
export function useImageCropper(image: ImageSize | null) {
  const [edit, setEdit] = useState<Edit | null>(null);
  // Cada foto nueva arranca con el encuadre inicial (estado derivado de la foto, sin efecto)
  const current = edit && edit.image === image ? edit : null;
  if (image && !current) setEdit({ image, crop: initialCrop(image) });
  const crop = current?.crop ?? null;

  const update = useCallback(
    (change: (image: ImageSize, crop: Crop) => Crop) =>
      setEdit((state) => (state ? { ...state, crop: change(state.image, state.crop) } : state)),
    [],
  );

  const gestureActions = useMemo(
    () => ({
      pan: (dx: number, dy: number, size: number) => update((i, c) => panBy(i, c, dx, dy, size)),
      zoom: (factor: number, focus?: FramePoint) => update((i, c) => zoomBy(i, c, factor, focus)),
    }),
    [update],
  );
  const frame = useCropGestures(gestureActions);

  return {
    crop,
    frame,
    box: image && crop ? displayBox(image, crop) : null,
    zoomRange: { min: image && crop ? minZoom(image, crop.showWhole) : 1, max: MAX_ZOOM },
    zoomText: crop ? `Zoom: ${zoomLabel(crop.zoom)}` : '',
    setZoom: (zoom: number) => update((i, c) => zoomAt(i, c, zoom)),
    zoomIn: () => gestureActions.zoom(ZOOM_STEP),
    zoomOut: () => gestureActions.zoom(1 / ZOOM_STEP),
    reset: () => update((i) => initialCrop(i)),
    setShowWhole: (on: boolean) => update((i, c) => setShowWhole(i, c, on)),
  };
}

export type ImageCropperController = ReturnType<typeof useImageCropper>;
