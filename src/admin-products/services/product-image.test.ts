import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminRequestError } from '../model';
import { removeProductImage, uploadProductImage } from './product-image';

const session = vi.hoisted(() => ({ token: 'jwt-de-prueba' as string | null }));
vi.mock('@/shared/supabase', () => ({
  getSupabase: async () => ({
    auth: {
      getSession: async () => ({
        data: { session: session.token ? { access_token: session.token } : null },
      }),
    },
  }),
}));

const fetchMock = vi.fn();
const full = new Blob(['grande'], { type: 'image/webp' });
const thumb = new Blob(['mini'], { type: 'image/webp' });
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  session.token = 'jwt-de-prueba';
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('uploadProductImage', () => {
  it('envía la foto y la miniatura a /api/fotos con el token de la sesión y devuelve la ruta', async () => {
    fetchMock.mockResolvedValue(reply(201, { path: 'products/p1/f1.webp' }));
    await expect(uploadProductImage('p1', full, thumb)).resolves.toBe('products/p1/f1.webp');
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/fotos');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ Authorization: 'Bearer jwt-de-prueba' });
    const form = init.body as FormData;
    expect(form.get('productId')).toBe('p1');
    expect((form.get('full') as File).size).toBe(full.size);
    expect((form.get('thumb') as File).size).toBe(thumb.size);
  });

  it('sin sesión no envía nada y pide volver a ingresar', async () => {
    session.token = null;
    await expect(uploadProductImage('p1', full, thumb)).rejects.toThrow(/sesión venció/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [401, /sesión venció/],
    [403, /no tiene permiso para esta acción/],
    [500, /Inténtalo de nuevo/],
  ])('HTTP %i: error con su mensaje', async (status, message) => {
    fetchMock.mockResolvedValue(reply(status, { error: 'x' }));
    const error = await uploadProductImage('p1', full, thumb).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AdminRequestError);
    expect((error as Error).message).toMatch(message);
  });

  it('sin la ruta en la respuesta (p. ej. la copia en Vercel, que no tiene /api/fotos): error', async () => {
    fetchMock.mockResolvedValue(new Response('<!doctype html>', { status: 200 }));
    await expect(uploadProductImage('p1', full, thumb)).rejects.toBeInstanceOf(AdminRequestError);
  });

  it('sin conexión: lo dice', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(uploadProductImage('p1', full, thumb)).rejects.toThrow(/Revisa tu conexión/);
  });
});

describe('removeProductImage', () => {
  it('borra por /api/fotos con la ruta codificada', async () => {
    fetchMock.mockResolvedValue(reply(200, { deleted: 'products/p1/f1.webp' }));
    await expect(removeProductImage('products/p1/f1.webp')).resolves.toBe(true);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/fotos?path=products%2Fp1%2Ff1.webp');
    expect(init.method).toBe('DELETE');
  });

  it('si falla devuelve false (queda un archivo sin uso, no rompe nada)', async () => {
    fetchMock.mockResolvedValue(reply(403, {}));
    await expect(removeProductImage('products/p1/f1.webp')).resolves.toBe(false);
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(removeProductImage('products/p1/f1.webp')).resolves.toBe(false);
  });
});
