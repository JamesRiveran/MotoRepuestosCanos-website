import { useCallback, useEffect, useRef, useState } from 'react';
import { checkImage, type Crop } from '../model';
import { loadImage, type LoadedImage } from './load-image';
import { renderCrop } from './render-crop';

/** Foto encuadrada en el formulario, todavía sin subir. */
export type PickedImage = {
  blob: Blob;
  type: string;
  name: string;
  size: number;
  previewUrl: string;
};

/**
 * Elegir, tomar o pegar una foto (RF-29, RN-19). Valida el tipo y la abre para encuadrarla
 * (`source`); al confirmar, genera la imagen cuadrada que se sube. Cancelar deja la foto anterior.
 * Pegar funciona en toda la página del formulario mientras no se esté escribiendo en un campo de
 * texto ni encuadrando otra foto.
 */
export function useImagePicker() {
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const cropping = useRef(false);

  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.previewUrl);
    },
    [picked],
  );
  useEffect(() => {
    cropping.current = source !== null;
    return () => {
      if (source) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  const pick = useCallback(async (file: File) => {
    setError(null);
    const check = checkImage(file);
    if (!check.ok) return setError(check.message);
    setProcessing(true);
    const loaded = await loadImage(file).catch(() => null);
    setProcessing(false);
    if (!loaded || loaded.width === 0 || loaded.height === 0) {
      return setError('No se pudo abrir la foto. Prueba con otra.');
    }
    setSource(loaded);
  }, []);

  const confirmCrop = useCallback(
    async (crop: Crop) => {
      if (!source) return;
      setProcessing(true);
      const blob = await renderCrop(source.element, source, crop).catch(() => null);
      setProcessing(false);
      if (!blob) {
        setError('No se pudo preparar la foto. Prueba con otra.');
      } else {
        setPicked({
          blob,
          type: blob.type,
          name: source.name,
          size: blob.size,
          previewUrl: URL.createObjectURL(blob),
        });
      }
      setSource(null);
    },
    [source],
  );

  const cancelCrop = useCallback(() => setSource(null), []);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest('input, textarea, [contenteditable="true"]');
      const file = Array.from(event.clipboardData?.files ?? []).find((f) =>
        f.type.startsWith('image/'),
      );
      if (!file || cropping.current || (typing && !target?.closest('[data-image-drop]'))) return;
      event.preventDefault();
      void pick(file);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [pick]);

  const clear = useCallback(() => {
    setPicked(null);
    setError(null);
  }, []);

  return { picked, source, error, processing, pick, confirmCrop, cancelCrop, clear };
}
