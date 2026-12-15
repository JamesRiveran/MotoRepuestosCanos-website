/** Foto elegida, abierta en el navegador y lista para encuadrar. */
export type LoadedImage = {
  /** URL temporal (`blob:`) de la foto original; se libera al terminar. */
  url: string;
  element: HTMLImageElement;
  width: number;
  height: number;
  name: string;
  /** Tiene partes transparentes (se le quitó el fondo): sin WebP se guarda en PNG. */
  transparent?: boolean;
};

/**
 * Abre la foto para encuadrarla. El navegador aplica la orientación de la cámara (EXIF) al leer el
 * tamaño y al dibujarla, así que una foto de teléfono en vertical se encuadra en vertical.
 */
export async function loadImage(file: File): Promise<LoadedImage> {
  const url = URL.createObjectURL(file);
  const element = new Image();
  element.src = url;
  try {
    await element.decode();
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  return {
    url,
    element,
    width: element.naturalWidth,
    height: element.naturalHeight,
    name: file.name || 'foto pegada',
  };
}
