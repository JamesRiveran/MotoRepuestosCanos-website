import { useCallback, useState } from 'react';

export type ImageReadyState = 'loading' | 'loaded' | 'failed';

/**
 * Estado de carga de una foto (v2.24): mientras carga se ve el recuadro skeleton y la foto entra con
 * un fundido corto al terminar. Si al montarse ya estaba en la caché del navegador (`complete`),
 * queda cargada antes de pintar: sin fundido ni un cuadro vacío. `key` reinicia el estado cuando
 * cambia la foto.
 */
export function useImageReady(key: string | null) {
  const [state, setState] = useState<{ key: string | null; value: ImageReadyState }>({
    key,
    value: 'loading',
  });
  const value = state.key === key ? state.value : 'loading';

  const ref = useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth > 0) setState({ key, value: 'loaded' });
    },
    [key],
  );

  return {
    state: value,
    imageProps: {
      ref,
      onLoad: () => setState({ key, value: 'loaded' }),
      onError: () => setState({ key, value: 'failed' }),
    },
  };
}
