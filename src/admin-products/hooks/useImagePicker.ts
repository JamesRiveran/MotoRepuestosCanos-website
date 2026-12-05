import { useCallback, useEffect, useState } from 'react';
import { checkImage } from '../model';
import { compressImage } from './compress-image';

/** Foto elegida en el formulario, todavía sin subir. */
export type PickedImage = {
  blob: Blob;
  type: string;
  name: string;
  size: number;
  previewUrl: string;
};

/**
 * Elegir, tomar o pegar una foto (RF-29, RN-19). Valida el tipo y comprime si pesa más de 2 MB.
 * Pegar funciona en toda la página del formulario mientras no se esté escribiendo en un campo de texto.
 */
export function useImagePicker() {
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.previewUrl);
    },
    [picked],
  );

  const pick = useCallback(async (file: File) => {
    setError(null);
    const check = checkImage(file);
    if (!check.ok) return setError(check.message);
    let blob: Blob = file;
    if (check.needsCompression) {
      setProcessing(true);
      const compressed = await compressImage(file).catch(() => null);
      setProcessing(false);
      if (!compressed)
        return setError('La foto pesa más de 2 MB y no se pudo reducir. Prueba con otra.');
      blob = compressed;
    }
    setPicked({
      blob,
      type: blob.type,
      name: file.name || 'foto pegada',
      size: blob.size,
      previewUrl: URL.createObjectURL(blob),
    });
  }, []);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest('input, textarea, [contenteditable="true"]');
      const file = Array.from(event.clipboardData?.files ?? []).find((f) =>
        f.type.startsWith('image/'),
      );
      if (!file || (typing && !target?.closest('[data-image-drop]'))) return;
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

  return { picked, error, processing, pick, clear };
}
