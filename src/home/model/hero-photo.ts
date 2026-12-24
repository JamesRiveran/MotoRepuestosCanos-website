/*
 * Foto del carrusel del inicio (AV2, v2.25). Es el LCP del inicio: index.html la anuncia con el mismo
 * srcset y sizes que usa el carrusel (plugin de vite.config.ts), así se pide en paralelo con el
 * JavaScript. Este archivo lo importa vite.config.ts: sin importaciones.
 */

/** Ancho desde el que la foto va a la derecha del texto; debajo, es una franja sobre el texto. */
export const HERO_SIDE_PHOTO_MIN_WIDTH = 1024;

/**
 * Lo que ocupa la foto: el 62 % del ancho al lado del texto (`.media` en HeroCarousel.module.css) y
 * todo el ancho en la franja del celular.
 */
export const HERO_PHOTO_SIZES = `(min-width: ${HERO_SIDE_PHOTO_MIN_WIDTH}px) 62vw, 100vw`;
