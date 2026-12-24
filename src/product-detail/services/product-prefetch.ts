/// <reference lib="dom" />
import { productDetailQuery } from '../model/product-query';

/*
 * Consulta adelantada de la ficha (fase 10c). index.html la arranca en línea, en paralelo con el
 * JavaScript del sitio, en vez de esperar a que la app cargue, cree el cliente de Supabase y
 * consulte. Es un GET simple (la clave pública va en la URL, sin cabeceras propias), así que el
 * navegador no hace la petición previa de CORS. Si llega la foto, se anuncia con un preload.
 *
 * Este archivo lo importa vite.config.ts: solo importaciones relativas y sin dependencias.
 */

/** Propiedad de window donde queda la consulta adelantada hasta que la ficha la toma. */
export const PRODUCT_PREFETCH_GLOBAL = '__canosProductPrefetch';

const ID_TOKEN = '__PRODUCT_ID__';

export type ProductPrefetchConfig = {
  /** URL REST de la ficha con la clave pública; `idToken` marca dónde va el id. */
  productUrl: string;
  idToken: string;
  /** Base pública de las fotos en R2 (como getProductImageUrl), terminada en «/». */
  imageBase: string;
  globalName: string;
  /**
   * Tiempo máximo de la consulta (AV3): la ficha espera esta respuesta antes de consultar con el
   * cliente, así que una que nunca llega la dejaba en su skeleton para siempre.
   */
  timeoutMs: number;
};

/** Consulta adelantada: el id de la URL y la fila (o null si no está publicada). */
export type ProductPrefetch = { id: string; row: Promise<unknown> };

export function productPrefetchConfig(env: {
  supabaseUrl: string;
  publishableKey: string;
  /** VITE_IMAGES_BASE_URL ya validada y terminada en «/» (ver shared/config/images.ts). */
  imagesBaseUrl: string;
  /** REQUEST_TIMEOUT_MS de shared/config/request-timeout.ts, el mismo del cliente. */
  timeoutMs: number;
}): ProductPrefetchConfig {
  const base = env.supabaseUrl.trim().replace(/\/+$/, '');
  const key = encodeURIComponent(env.publishableKey.trim());
  return {
    productUrl: `${base}/rest/v1/products?${productDetailQuery(ID_TOKEN)}&apikey=${key}`,
    idToken: ID_TOKEN,
    imageBase: env.imagesBaseUrl,
    globalName: PRODUCT_PREFETCH_GLOBAL,
    timeoutMs: env.timeoutMs,
  };
}

/**
 * Corre en línea en index.html antes que el resto del sitio. Se serializa con toString(): debe ser
 * autocontenida (nada de importaciones ni variables de fuera). Si algo falla, no deja nada y la
 * ficha consulta como siempre.
 */
export function startProductPrefetch(config: ProductPrefetchConfig): void {
  try {
    const match =
      /^\/productos\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(
        window.location.pathname,
      );
    const id = match?.[1];
    if (!id || typeof window.fetch !== 'function') return;

    // Sin respuesta a tiempo, falla y la ficha consulta con el cliente (que tiene su propio límite)
    let signal: AbortSignal | undefined;
    if (typeof AbortController === 'function') {
      const controller = new AbortController();
      window.setTimeout(() => controller.abort(), config.timeoutMs);
      signal = controller.signal;
    }
    const row = window
      .fetch(config.productUrl.replace(config.idToken, id), { signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((rows: unknown) => {
        if (!Array.isArray(rows)) throw new Error('Respuesta inesperada');
        const first: unknown = rows[0] ?? null;
        const path =
          first && typeof first === 'object' && 'image_path' in first ? first.image_path : null;
        if (typeof path === 'string' && path !== '') {
          const link = document.createElement('link');
          link.rel = 'preload';
          link.setAttribute('as', 'image');
          link.href = encodeURI(config.imageBase + path.replace(/^\/+/, ''));
          link.setAttribute('fetchpriority', 'high');
          document.head.appendChild(link);
        }
        return first;
      });
    // El error lo maneja quien la tome; aquí solo se evita el aviso de promesa sin manejar
    row.catch(() => undefined);
    (window as unknown as Record<string, unknown>)[config.globalName] = { id, row };
  } catch {
    // Sin consulta adelantada: la ficha consulta como siempre
  }
}

/** Código en línea para index.html. */
export function productPrefetchScript(config: ProductPrefetchConfig): string {
  return `(${startProductPrefetch.toString()})(${JSON.stringify(config)});`;
}
