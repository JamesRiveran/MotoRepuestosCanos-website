import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PRODUCT_PREFETCH_GLOBAL,
  productPrefetchConfig,
  productPrefetchScript,
  startProductPrefetch,
  type ProductPrefetch,
} from './product-prefetch';

const ID = '3f1c2a4e-9b7d-4c1e-8a2b-1234567890ab';
const config = productPrefetchConfig({
  supabaseUrl: 'https://demo.supabase.co/',
  publishableKey: 'sb_publishable_prueba',
  imagesBaseUrl: 'https://img.ejemplo.com/',
  timeoutMs: 10_000,
});

const store = window as unknown as Record<string, ProductPrefetch | undefined>;
const fetchMock = vi.fn();
const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));
const preloads = () =>
  [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]')].map(
    (link) => link.href,
  );

describe('consulta adelantada de la ficha', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    window.history.pushState({}, '', `/productos/${ID}`);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete store[PRODUCT_PREFETCH_GLOBAL];
    document.head.querySelectorAll('link[rel="preload"]').forEach((link) => link.remove());
    window.history.pushState({}, '', '/');
  });

  it('una respuesta que no llega se cancela pasado el tiempo máximo y la ficha consulta sola', async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal!.addEventListener('abort', () => reject(new Error('cancelada')));
          }),
      );
      startProductPrefetch(config);
      const row = store[PRODUCT_PREFETCH_GLOBAL]!.row;
      const outcome = expect(row).rejects.toThrow('cancelada');
      await vi.advanceTimersByTimeAsync(10_000);
      await outcome;
    } finally {
      vi.useRealTimers();
    }
  });

  it('en la ficha pide el producto con un GET simple y solo columnas públicas', async () => {
    fetchMock.mockReturnValue(json([{ id: ID, image_path: null }]));
    startProductPrefetch(config);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    // Solo la señal del tiempo máximo: sin cabeceras propias ni método, así el navegador no hace
    // la petición previa de CORS
    expect(Object.keys(init as object)).toEqual(['signal']);
    expect((init as RequestInit).signal).toBeInstanceOf(AbortSignal);
    const parsed = new URL(url as string);
    expect(parsed.origin + parsed.pathname).toBe('https://demo.supabase.co/rest/v1/products');
    expect(parsed.searchParams.get('id')).toBe(`eq.${ID}`);
    expect(parsed.searchParams.get('is_active')).toBe('eq.true');
    expect(parsed.searchParams.get('apikey')).toBe('sb_publishable_prueba');
    expect(parsed.searchParams.get('select')).not.toMatch(/stock/i);
    expect(String(url)).not.toMatch(/stock/i);

    expect(store[PRODUCT_PREFETCH_GLOBAL]?.id).toBe(ID);
    await expect(store[PRODUCT_PREFETCH_GLOBAL]?.row).resolves.toEqual({
      id: ID,
      image_path: null,
    });
    expect(preloads()).toEqual([]);
  });

  it('anuncia la foto con la misma URL que usa la ficha', async () => {
    fetchMock.mockReturnValue(json([{ id: ID, image_path: 'products/x/foto 1.webp' }]));
    startProductPrefetch(config);
    await store[PRODUCT_PREFETCH_GLOBAL]?.row;
    expect(preloads()).toEqual(['https://img.ejemplo.com/products/x/foto%201.webp']);
  });

  it('si el producto no está publicado deja null', async () => {
    fetchMock.mockReturnValue(json([]));
    startProductPrefetch(config);
    await expect(store[PRODUCT_PREFETCH_GLOBAL]?.row).resolves.toBeNull();
  });

  it('si Supabase responde con error, la consulta adelantada falla (y la ficha usa el respaldo)', async () => {
    fetchMock.mockReturnValue(json({ message: 'permiso' }, 401));
    startProductPrefetch(config);
    await expect(store[PRODUCT_PREFETCH_GLOBAL]?.row).rejects.toThrow('HTTP 401');
    expect(preloads()).toEqual([]);
  });

  it.each(['/', '/productos', '/productos/10458', `/productos/${ID}/extra`, '/carrito'])(
    'fuera de la ficha (%s) no pide nada',
    (path) => {
      window.history.pushState({}, '', path);
      startProductPrefetch(config);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(store[PRODUCT_PREFETCH_GLOBAL]).toBeUndefined();
    },
  );

  it('si fetch lanza al instante no rompe la página ni deja nada', () => {
    fetchMock.mockImplementation(() => {
      throw new Error('sin red');
    });
    expect(() => startProductPrefetch(config)).not.toThrow();
    expect(store[PRODUCT_PREFETCH_GLOBAL]).toBeUndefined();
  });

  it('el script en línea es autocontenido: funciona igual al ejecutarlo serializado', async () => {
    fetchMock.mockReturnValue(json([{ id: ID, image_path: null }]));
    const script = productPrefetchScript(config);
    expect(script).not.toMatch(/stock/i);
    new Function(script)();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(store[PRODUCT_PREFETCH_GLOBAL]?.row).resolves.toEqual({
      id: ID,
      image_path: null,
    });
  });
});
