import { useCallback, useEffect, useRef, useState } from 'react';
import { checkImage, type BackgroundOptions, type Crop } from '../model';
import { loadImage, type LoadedImage } from './load-image';
import { removeImageBackground } from './remove-background';
import { renderCrop } from './render-crop';

/** Foto encuadrada en el formulario, todavía sin subir. */
export type PickedImage = {
  /** Foto grande (1200 px como máximo). */
  blob: Blob;
  /** Miniatura de 400 px, del mismo tipo. */
  thumb: Blob;
  type: string;
  name: string;
  size: number;
  previewUrl: string;
};

/** Foto en preparación: la original (paso «Quitar fondo») y la que se encuadra. */
type Session = { original: LoadedImage; cropSource: LoadedImage | null };

const urlsOf = (session: Session | null) =>
  new Set([session?.original.url, session?.cropSource?.url].filter((url) => url !== undefined));

/**
 * Elegir, tomar o pegar una foto (RF-29, RN-19). Valida el tipo y la abre en dos pasos: «Quitar
 * fondo» (`original`, se puede saltar) y el encuadre (`source`); al confirmar, genera la imagen
 * cuadrada que se sube. Cancelar en cualquier paso deja la foto anterior. Pegar funciona en toda la
 * página del formulario mientras no se esté escribiendo en un campo de texto ni preparando otra foto.
 */
/** `enabled` false (sin «Subir y editar fotos»): no escucha el pegado de fotos. */
export function useImagePicker(enabled = true) {
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Error del paso «Quitar fondo»: se muestra dentro del diálogo. */
  const [backgroundError, setBackgroundError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const busy = useRef(false);
  const liveUrls = useRef(new Set<string>());

  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.previewUrl);
    },
    [picked],
  );
  // Libera las fotos temporales que ya no usa ningún paso
  useEffect(() => {
    busy.current = session !== null;
    const current = urlsOf(session);
    for (const url of liveUrls.current) if (!current.has(url)) URL.revokeObjectURL(url);
    liveUrls.current = current;
  }, [session]);
  useEffect(() => {
    const urls = liveUrls;
    return () => urls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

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
    setBackgroundError(null);
    setSession({ original: loaded, cropSource: null });
  }, []);

  const keepBackground = useCallback(
    () => setSession((s) => s && { ...s, cropSource: s.original }),
    [],
  );

  const applyBackground = useCallback(
    async (options: BackgroundOptions) => {
      if (!session) return;
      setProcessing(true);
      const result = await removeImageBackground(session.original, options).catch(() => null);
      setProcessing(false);
      if (!result) {
        setBackgroundError('No se pudo quitar el fondo. Prueba de nuevo o mantén el fondo.');
        return;
      }
      setBackgroundError(null);
      setSession((s) => (s?.original === session.original ? { ...s, cropSource: result } : s));
    },
    [session],
  );

  const source = session?.cropSource ?? null;

  const confirmCrop = useCallback(
    async (crop: Crop) => {
      if (!source) return;
      setProcessing(true);
      const photo = await renderCrop(source.element, source, crop, source.transparent).catch(
        () => null,
      );
      setProcessing(false);
      if (!photo) {
        setError('No se pudo preparar la foto. Prueba con otra.');
      } else {
        setPicked({
          blob: photo.full,
          thumb: photo.thumb,
          type: photo.full.type,
          name: source.name,
          size: photo.full.size,
          previewUrl: URL.createObjectURL(photo.full),
        });
      }
      setSession(null);
    },
    [source],
  );

  const cancel = useCallback(() => setSession(null), []);

  useEffect(() => {
    if (!enabled) return;
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest('input, textarea, [contenteditable="true"]');
      const file = Array.from(event.clipboardData?.files ?? []).find((f) =>
        f.type.startsWith('image/'),
      );
      if (!file || busy.current || (typing && !target?.closest('[data-image-drop]'))) return;
      event.preventDefault();
      void pick(file);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [pick, enabled]);

  const clear = useCallback(() => {
    setPicked(null);
    setError(null);
  }, []);

  return {
    picked,
    /** Foto en el paso «Quitar fondo» (null fuera de ese paso). */
    original: session && !session.cropSource ? session.original : null,
    /** Foto en el paso de encuadre. */
    source,
    error,
    backgroundError,
    processing,
    pick,
    keepBackground,
    applyBackground,
    confirmCrop,
    cancelCrop: cancel,
    clear,
  };
}
