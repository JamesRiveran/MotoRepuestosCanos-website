/*
 * Foto del carrusel del inicio (AV2, v2.25). Es el LCP del inicio: index.html la anuncia con el mismo
 * srcset y sizes que usa el carrusel (plugin de vite.config.ts), así se pide en paralelo con el
 * JavaScript. Este archivo lo importa vite.config.ts: sin importaciones.
 */

/** Ancho desde el que la foto va a la derecha del texto; debajo, es una franja sobre el texto. */
export const HERO_SIDE_PHOTO_MIN_WIDTH = 1024;

/**
 * Pantallas anchas: la foto del mosaico (7:3, la pieza a la derecha) en el 62 % derecho (`.media`
 * en HeroCarousel.module.css).
 */
export const HERO_WIDE_PHOTO_MEDIA = `(min-width: ${HERO_SIDE_PHOTO_MIN_WIDTH}px)`;
export const HERO_WIDE_PHOTO_SIZES = '62vw';

/**
 * Pantallas angostas (AV3, 24-dic): la versión centrada en 3:2 a todo el ancho de la franja. Desde
 * 660 px la franja tiene tope de alto y la foto queda centrada sin ocupar todo el ancho, así que
 * 100vw sobra un poco ahí, nunca falta.
 */
export const HERO_NARROW_PHOTO_MEDIA = `(max-width: ${HERO_SIDE_PHOTO_MIN_WIDTH - 1}px)`;
export const HERO_NARROW_PHOTO_SIZES = '100vw';
