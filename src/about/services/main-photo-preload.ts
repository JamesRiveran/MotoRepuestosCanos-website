/// <reference lib="dom" />

/*
 * Foto principal de Quiénes somos: es lo más grande de la página (LCP), pero el navegador solo la
 * descubre cuando la app ya cargó. index.html la anuncia en línea con un preload del mismo srcset
 * y sizes que usa la página, para que se descargue en paralelo con el JavaScript.
 *
 * Este archivo lo importa vite.config.ts: solo importaciones relativas y sin dependencias.
 */

export type MainPhotoPreloadConfig = {
  /** Ruta de la página (p. ej. «/nosotros»). */
  path: string;
  src: string;
  srcSet: string;
  sizes: string;
  /**
   * Solo para estas pantallas (`media` del preload): una foto con una versión por ancho de pantalla
   * se anuncia una vez por versión y el navegador pide solo la que le toca (el inicio, AV3).
   */
  media?: string;
};

/**
 * Se serializa con toString(): debe ser autocontenida (nada de importaciones ni variables de fuera).
 */
export function startMainPhotoPreload(config: MainPhotoPreloadConfig): void {
  try {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path !== config.path) return;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.setAttribute('as', 'image');
    link.setAttribute('href', config.src);
    link.setAttribute('imagesrcset', config.srcSet);
    link.setAttribute('imagesizes', config.sizes);
    if (config.media) link.setAttribute('media', config.media);
    link.setAttribute('fetchpriority', 'high');
    document.head.appendChild(link);
  } catch {
    // Sin el anuncio, la foto se pide como siempre
  }
}

/** Código en línea para index.html. */
export function mainPhotoPreloadScript(config: MainPhotoPreloadConfig): string {
  return `(${startMainPhotoPreload.toString()})(${JSON.stringify(config)});`;
}
