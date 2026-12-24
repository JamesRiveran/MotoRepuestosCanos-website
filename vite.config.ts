/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { MAIN_PHOTO_SIZES } from './src/about/model/main-photo';
import { mainPhotoPreloadScript } from './src/about/services/main-photo-preload';
import {
  HERO_NARROW_PHOTO_MEDIA,
  HERO_NARROW_PHOTO_SIZES,
  HERO_WIDE_PHOTO_MEDIA,
  HERO_WIDE_PHOTO_SIZES,
} from './src/home/model/hero-photo';
import { content } from './src/shared/config/content';
import { normalizeImagesBaseUrl } from './src/shared/config/images';
import { REQUEST_TIMEOUT_MS } from './src/shared/config/request-timeout';
import { routes } from './src/shared/config/routes';
import { themeScript } from './src/shared/layout/theme/theme-script';
import {
  productPrefetchConfig,
  productPrefetchScript,
} from './src/product-detail/services/product-prefetch';

// Node ≥ 22 trae un localStorage experimental que tapa el de jsdom en las pruebas (en Node 26 está activo
// y falla sin --localstorage-file). Se apaga solo en los procesos de prueba; el navegador no se afecta.
const nodeMajor = Number(process.versions.node.split('.')[0]);

/**
 * El cliente de Supabase va en un archivo aparte (carga diferida, ver shared/supabase/get-supabase.ts),
 * pero todas las páginas públicas lo necesitan para pedir datos: se anuncia en index.html para que
 * el navegador lo descargue en paralelo con el paquete principal en vez de después.
 */
function preloadSupabaseClient(): Plugin {
  return {
    name: 'preload-supabase-client',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const chunk = Object.values(ctx.bundle ?? {}).find(
          (item) =>
            item.type === 'chunk' &&
            item.facadeModuleId?.replaceAll('\\', '/').endsWith('src/shared/supabase/client.ts'),
        );
        if (!chunk) return [];
        return [
          {
            tag: 'link',
            attrs: { rel: 'modulepreload', crossorigin: true, href: '/' + chunk.fileName },
            injectTo: 'head',
          },
        ];
      },
    },
  };
}

/**
 * Variables solo de compilación (no las lee la app; por eso no pasan por src/shared/config/env.ts):
 * - VITE_NOINDEX=true: sitio de demostración. Agrega <meta name="robots" content="noindex, nofollow">
 *   y un robots.txt que bloquea todo. Sin la variable (o en false), robots.txt permite indexar.
 * - VITE_SITE_URL: dirección pública del sitio (https, sin barra final). Vuelve absoluta la imagen
 *   Open Graph (las redes sociales no aceptan rutas relativas). Sin la variable queda relativa.
 */
function siteIndexing(env: Record<string, string>): Plugin {
  const flag = (env.VITE_NOINDEX ?? '').trim().toLowerCase();
  if (!['', 'true', 'false'].includes(flag)) {
    throw new Error(`VITE_NOINDEX debe ser true o false (o no estar definida); vale «${flag}».`);
  }
  const noindex = flag === 'true';
  const siteUrl = (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '');
  if (siteUrl && !/^https:\/\/[^/\s]+$/.test(siteUrl)) {
    throw new Error(
      `VITE_SITE_URL debe ser https://dominio, sin ruta ni barra final; vale «${siteUrl}».`,
    );
  }
  const OG_IMAGE = 'content="/og-image.png"';

  return {
    name: 'site-indexing',
    apply: 'build',
    transformIndexHtml(html) {
      if (!html.includes(OG_IMAGE))
        throw new Error('index.html ya no tiene og:image="/og-image.png"');
      return {
        html: siteUrl ? html.replace(OG_IMAGE, `content="${siteUrl}/og-image.png"`) : html,
        tags: noindex
          ? [
              {
                tag: 'meta',
                attrs: { name: 'robots', content: 'noindex, nofollow' },
                injectTo: 'head',
              },
            ]
          : [],
      };
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: ['User-agent: *', noindex ? 'Disallow: /' : 'Allow: /', ''].join('\n'),
      });
    },
  };
}

/**
 * Modo claro y oscuro (RF-51): un script en línea aplica el tema antes del primer pintado (sin
 * parpadeo). Va justo después de <meta charset>, antes de todo lo demás (también del script de la
 * ficha). La lógica está en src/shared/layout/theme/theme-script.ts.
 */
function applyThemeEarly(): Plugin {
  // Después de las etiquetas theme-color (el script las ajusta a la elección guardada) y antes de
  // cualquier hoja de estilos
  const ANCHOR = /(?:<meta name="theme-color"[^>]*\/>\s*)+/;
  return {
    name: 'apply-theme-early',
    transformIndexHtml(html) {
      const anchor = ANCHOR.exec(html);
      if (!anchor)
        throw new Error('index.html ya no tiene las etiquetas <meta name="theme-color">');
      if (
        html.indexOf('rel="stylesheet"') !== -1 &&
        html.indexOf('rel="stylesheet"') < anchor.index
      )
        throw new Error('el script del tema debe ir antes de las hojas de estilos');
      return html.replace(
        anchor[0],
        `${anchor[0].trimEnd()}\n    <script>${themeScript()}</script>\n    `,
      );
    },
  };
}

/**
 * Ficha de producto (fase 10c): un script en línea pide el producto en cuanto llega el HTML, en
 * paralelo con el JavaScript (ver src/product-detail/services/product-prefetch.ts). Va justo después
 * de `viewport` y antes de las hojas de estilo: un script en línea detrás de un CSS espera a que
 * ese CSS cargue. Sin las variables de Supabase no se agrega y la ficha consulta como siempre.
 */
function prefetchProductDetail(env: Record<string, string>): Plugin {
  const supabaseUrl = (env.VITE_SUPABASE_URL ?? '').trim();
  const publishableKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  const imagesBaseUrl = normalizeImagesBaseUrl(env.VITE_IMAGES_BASE_URL);
  if (!imagesBaseUrl) throw new Error('VITE_IMAGES_BASE_URL debe ser una URL válida (sin ? ni #)');
  const ANCHOR = /<meta name="viewport"[^>]*>/;

  return {
    name: 'prefetch-product-detail',
    transformIndexHtml(html) {
      if (!supabaseUrl || !publishableKey) return html;
      const anchor = ANCHOR.exec(html);
      if (!anchor) throw new Error('index.html ya no tiene <meta name="viewport">');
      const script = productPrefetchScript(
        productPrefetchConfig({
          supabaseUrl,
          publishableKey,
          imagesBaseUrl,
          timeoutMs: REQUEST_TIMEOUT_MS,
        }),
      );
      return html.replace(anchor[0], `${anchor[0]}\n    <script>${script}</script>`);
    },
  };
}

/**
 * Quiénes somos: un script en línea anuncia la foto principal (su LCP) en cuanto llega el HTML, con
 * el mismo srcset y sizes de la página (ver src/about/services/main-photo-preload.ts).
 */
function preloadAboutPhoto(): Plugin {
  const ANCHOR = /<meta name="viewport"[^>]*>/;
  return {
    name: 'preload-about-photo',
    transformIndexHtml(html) {
      const photo = content.about.photos[0];
      if (!photo) return html;
      const anchor = ANCHOR.exec(html);
      if (!anchor) throw new Error('index.html ya no tiene <meta name="viewport">');
      const script = mainPhotoPreloadScript({
        path: routes.about,
        src: photo.src,
        srcSet: photo.srcSet,
        sizes: MAIN_PHOTO_SIZES,
      });
      return html.replace(anchor[0], `${anchor[0]}\n    <script>${script}</script>`);
    },
  };
}

/**
 * Inicio (AV2, v2.25): la foto del primer slide del carrusel es su LCP. Se anuncia igual que la de
 * Quiénes somos, con el srcset y sizes del carrusel (src/home/model/hero-photo.ts).
 */
function preloadHomeHeroPhoto(): Plugin {
  const ANCHOR = /<meta name="viewport"[^>]*>/;
  return {
    name: 'preload-home-hero-photo',
    transformIndexHtml(html) {
      const slide = content.heroSlides[0];
      if (!slide?.image) return html;
      const anchor = ANCHOR.exec(html);
      if (!anchor) throw new Error('index.html ya no tiene <meta name="viewport">');
      const { image, narrowImage } = slide;
      // Con versión angosta (AV3), un anuncio por versión: cada pantalla pide solo la suya
      const configs: { photo: typeof image; sizes: string; media?: string }[] = narrowImage
        ? [
            { photo: narrowImage, sizes: HERO_NARROW_PHOTO_SIZES, media: HERO_NARROW_PHOTO_MEDIA },
            { photo: image, sizes: HERO_WIDE_PHOTO_SIZES, media: HERO_WIDE_PHOTO_MEDIA },
          ]
        : [{ photo: image, sizes: `${HERO_WIDE_PHOTO_MEDIA} ${HERO_WIDE_PHOTO_SIZES}, 100vw` }];
      const scripts = configs.map(({ photo, sizes, media }) =>
        mainPhotoPreloadScript({
          path: routes.home,
          src: photo.src,
          srcSet: photo.srcSet,
          sizes,
          ...(media ? { media } : {}),
        }),
      );
      return html.replace(
        anchor[0],
        [anchor[0], ...scripts.map((script) => `    <script>${script}</script>`)].join('\n'),
      );
    },
  };
}

/**
 * Versión de la compilación: el commit que compila Cloudflare (WORKERS_CI_COMMIT_SHA) o Vercel
 * (VERCEL_GIT_COMMIT_SHA), o la hora. Invalida la caché pública guardada en el navegador (v2.13).
 */
const BUILD_ID =
  process.env.WORKERS_CI_COMMIT_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36);

export default defineConfig(({ mode }) => ({
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [
    react(),
    preloadSupabaseClient(),
    siteIndexing(loadEnv(mode, process.cwd(), 'VITE_')),
    prefetchProductDetail(loadEnv(mode, process.cwd(), 'VITE_')),
    applyThemeEarly(),
    preloadAboutPhoto(),
    preloadHomeHeroPhoto(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // Las pruebas de punta a punta (e2e/) las corre Playwright, no Vitest
    include: [
      'src/**/*.test.{ts,tsx}',
      'scripts/**/*.test.ts',
      'worker/**/*.test.ts',
      'supabase/functions/**/*.test.ts',
      'supabase/tests/**/*.test.ts',
    ],
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    execArgv: nodeMajor >= 22 ? ['--no-experimental-webstorage'] : [],
    css: { modules: { classNameStrategy: 'non-scoped' } },
    // Valores de prueba: env.ts exige estas variables al importar el cliente
    env: {
      VITE_SUPABASE_URL: 'https://test.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      VITE_WHATSAPP_NUMBER: '50600000000',
      VITE_IMAGES_BASE_URL: 'https://img.test.com/',
    },
  },
}));
