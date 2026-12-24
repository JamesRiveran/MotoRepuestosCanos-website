import { afterEach, describe, expect, it } from 'vitest';
import { content, routes } from '@/shared/config';
import { MAIN_PHOTO_SIZES } from '../model/main-photo';
import { mainPhotoPreloadScript, type MainPhotoPreloadConfig } from './main-photo-preload';

const config: MainPhotoPreloadConfig = {
  path: '/nosotros',
  src: '/nosotros/local-800.webp',
  srcSet: '/nosotros/local-480.webp 480w, /nosotros/local-800.webp 800w',
  sizes: MAIN_PHOTO_SIZES,
};

const preloads = () => document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"]');

function runAt(path: string) {
  window.history.replaceState(null, '', path);
  new Function(mainPhotoPreloadScript(config))();
}

afterEach(() => {
  preloads().forEach((link) => link.remove());
  window.history.replaceState(null, '', '/');
});

describe('anuncio de la foto principal de Quiénes somos', () => {
  it('en /nosotros anuncia la foto con su srcset y sizes, con prioridad alta', () => {
    runAt('/nosotros/');
    const [link] = preloads();
    expect(link).toBeDefined();
    expect(link!.getAttribute('as')).toBe('image');
    expect(link!.getAttribute('imagesrcset')).toBe(config.srcSet);
    expect(link!.getAttribute('imagesizes')).toBe(MAIN_PHOTO_SIZES);
    expect(link!.getAttribute('fetchpriority')).toBe('high');
  });

  it('sin media vale para todas las pantallas; con media, solo para esas', () => {
    runAt('/nosotros');
    expect(preloads()[0]!.hasAttribute('media')).toBe(false);
    preloads().forEach((link) => link.remove());
    new Function(mainPhotoPreloadScript({ ...config, media: '(max-width: 1023px)' }))();
    expect(preloads()[0]!.getAttribute('media')).toBe('(max-width: 1023px)');
  });

  it('en otras páginas no anuncia nada', () => {
    runAt('/productos');
    runAt('/');
    expect(preloads()).toHaveLength(0);
  });

  it('la ruta de Quiénes somos es la del router y hay una foto que anunciar', () => {
    expect(routes.about).toBe(config.path);
    expect(content.about.photos[0]?.srcSet).toBeTruthy();
  });
});
