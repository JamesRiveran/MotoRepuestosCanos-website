// @vitest-environment node
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createJwksSource } from './auth';
import { createPermissionChecker } from './permissions';
import { handleRequest } from './handler';
import { IMAGE_CACHE_CONTROL, MAX_IMAGE_BYTES } from './photos';
import type { Deps, Env, ImagesBucket, PermissionChecker, PublicJwk } from './types';

const SUPABASE_URL = 'https://proyecto.supabase.co';
const NOW = 1_800_000_000;
const PRODUCT = '0b7c6a1e-1111-4222-8333-944455556666';
const PHOTO_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const KID = 'clave-1';

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const enc = (value: unknown) => base64Url(new TextEncoder().encode(JSON.stringify(value)));

let keys: CryptoKeyPair;
let otherKeys: CryptoKeyPair;
let publicJwk: PublicJwk;

beforeAll(async () => {
  const params = { name: 'ECDSA', namedCurve: 'P-256' } as const;
  keys = await crypto.subtle.generateKey(params, true, ['sign', 'verify']);
  otherKeys = await crypto.subtle.generateKey(params, true, ['sign', 'verify']);
  publicJwk = { ...(await crypto.subtle.exportKey('jwk', keys.publicKey)), kid: KID, alg: 'ES256' };
});

type Claims = Record<string, unknown>;

async function token(
  claims: Claims = {},
  options: { kid?: string; alg?: string; key?: CryptoKey } = {},
) {
  const header = enc({ alg: options.alg ?? 'ES256', kid: options.kid ?? KID, typ: 'JWT' });
  const payload = enc({
    sub: 'usuario-1',
    iss: `${SUPABASE_URL}/auth/v1`,
    aud: 'authenticated',
    exp: NOW + 3600,
    app_metadata: { role: 'admin' },
    ...claims,
  });
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    options.key ?? keys.privateKey,
    new TextEncoder().encode(`${header}.${payload}`),
  );
  return `${header}.${payload}.${base64Url(new Uint8Array(signature))}`;
}

function fakeBucket() {
  const objects = new Map<
    string,
    { bytes: ArrayBuffer; contentType: string; cacheControl: string }
  >();
  const bucket: ImagesBucket = {
    put: vi.fn(async (key, value, options) => {
      objects.set(key, { bytes: value, ...options.httpMetadata });
    }),
    delete: vi.fn(async (input) => {
      for (const key of Array.isArray(input) ? input : [input]) objects.delete(key);
    }),
    get: vi.fn(async (key) => {
      const object = objects.get(key);
      return object
        ? {
            body: new Blob([object.bytes]).stream(),
            httpMetadata: { contentType: object.contentType },
          }
        : null;
    }),
  };
  return { bucket, objects };
}

function setup(
  envExtra: Partial<Env> = {},
  permissions: Partial<Record<string, 'yes' | 'no' | 'error'>> = {},
) {
  const { bucket, objects } = fakeBucket();
  const assets = { fetch: vi.fn(async (_request: Request) => new Response('sitio')) };
  const env: Env = {
    ASSETS: assets,
    PRODUCT_IMAGES: bucket,
    SUPABASE_URL,
    ...envExtra,
  };
  const jwks = vi.fn(async () => [publicJwk]);
  const hasPermission = vi.fn<PermissionChecker>(
    async (_token, module) => permissions[module] ?? 'no',
  );
  const deps: Deps = { jwks, hasPermission, now: () => NOW, randomId: () => PHOTO_ID };
  const call = (request: Request) => handleRequest(request, env, deps);
  return { env, deps, bucket, objects, assets, jwks, hasPermission, call };
}

const WEBP = new Uint8Array([
  ...new TextEncoder().encode('RIFF'),
  0x24,
  0,
  0,
  0,
  ...new TextEncoder().encode('WEBPVP8 '),
  0,
  0,
  0,
  0,
]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const GIF = new TextEncoder().encode('GIF89a......');

function uploadRequest(
  auth: string | null,
  parts: { productId?: string; full?: BlobPart; thumb?: BlobPart; fullType?: string } = {},
) {
  const form = new FormData();
  form.set('productId', parts.productId ?? PRODUCT);
  form.set(
    'full',
    new File([parts.full ?? WEBP], 'foto.webp', { type: parts.fullType ?? 'image/webp' }),
  );
  form.set('thumb', new File([parts.thumb ?? WEBP], 'foto-400.webp', { type: 'image/webp' }));
  return new Request('https://motorepuestoscanos.com/api/fotos', {
    method: 'POST',
    headers: auth ? { Authorization: auth } : {},
    body: form,
  });
}

const deleteRequest = (auth: string | null, path: string) =>
  new Request(`https://motorepuestoscanos.com/api/fotos?path=${encodeURIComponent(path)}`, {
    method: 'DELETE',
    headers: auth ? { Authorization: auth } : {},
  });

const PATH = `products/${PRODUCT}/${PHOTO_ID}.webp`;
const THUMB = `products/${PRODUCT}/${PHOTO_ID}-400.webp`;

describe('Worker: rutas que no son /api', () => {
  it('un archivo que existe pasa tal cual', async () => {
    const { call, assets } = setup();
    const response = await call(
      new Request('https://motorepuestoscanos.com/logo-canos-claro.webp'),
    );
    expect(await response.text()).toBe('sitio');
    expect(assets.fetch).toHaveBeenCalledOnce();
  });

  it('una página de la SPA que no es un archivo recibe la página de la aplicación', async () => {
    const { call, assets } = setup();
    assets.fetch.mockImplementation(async (request: Request) =>
      new URL(request.url).pathname === '/'
        ? new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } })
        : new Response('Not Found', { status: 404 }),
    );
    const response = await call(new Request('https://motorepuestoscanos.com/productos/x?q=casco'));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<!doctype html>');
    expect(new URL(assets.fetch.mock.calls[1]![0].url).pathname).toBe('/');
  });

  it('un archivo inexistente de /assets/ da 404 sin caché (nunca la página)', async () => {
    const { call, assets } = setup();
    assets.fetch.mockImplementation(async () => new Response('Not Found', { status: 404 }));
    const response = await call(
      new Request('https://motorepuestoscanos.com/assets/index-viejo.css'),
    );
    expect(response.status).toBe(404);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(assets.fetch).toHaveBeenCalledOnce();
  });

  it('un POST a una ruta que no existe no recibe la página', async () => {
    const { call, assets } = setup();
    assets.fetch.mockImplementation(async () => new Response('Not Found', { status: 404 }));
    const response = await call(
      new Request('https://motorepuestoscanos.com/productos', { method: 'POST' }),
    );
    expect(response.status).toBe(404);
    expect(assets.fetch).toHaveBeenCalledOnce();
  });

  it('una ruta /api desconocida da 404 sin tocar los archivos estáticos', async () => {
    const { call, assets } = setup();
    const response = await call(new Request('https://motorepuestoscanos.com/api/otra'));
    expect(response.status).toBe(404);
    expect(assets.fetch).not.toHaveBeenCalled();
  });
});

describe('POST /api/fotos: autenticación', () => {
  it('JWT válido de administrador: guarda la foto y la miniatura con su caché y devuelve la ruta', async () => {
    const { call, objects, bucket } = setup();
    const response = await call(uploadRequest(`Bearer ${await token()}`));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ path: PATH });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect([...objects.keys()]).toEqual([PATH, THUMB]);
    expect(objects.get(PATH)).toMatchObject({
      contentType: 'image/webp',
      cacheControl: IMAGE_CACHE_CONTROL,
    });
    expect(bucket.put).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['sin token', null],
    ['token mal formado', 'Bearer abc.def'],
    ['otro esquema', 'Basic abc'],
  ])('%s: 401', async (_name, auth) => {
    const { call, objects } = setup();
    expect((await call(uploadRequest(auth))).status).toBe(401);
    expect(objects.size).toBe(0);
  });

  it('vencido: 401', async () => {
    const { call } = setup();
    const expired = await token({ exp: NOW - 120 });
    expect((await call(uploadRequest(`Bearer ${expired}`))).status).toBe(401);
  });

  it('firmado con otra clave: 401', async () => {
    const { call } = setup();
    const forged = await token({}, { key: otherKeys.privateKey });
    expect((await call(uploadRequest(`Bearer ${forged}`))).status).toBe(401);
  });

  it('kid desconocido: pide las claves de nuevo una vez y responde 401', async () => {
    const { call, jwks } = setup();
    const unknown = await token({}, { kid: 'otra' });
    expect((await call(uploadRequest(`Bearer ${unknown}`))).status).toBe(401);
    expect(jwks).toHaveBeenCalledTimes(2);
    expect(jwks).toHaveBeenLastCalledWith({ refresh: true });
  });

  it.each([
    ['emisor de otro proyecto', { iss: 'https://otro.supabase.co/auth/v1' }],
    ['audiencia distinta', { aud: 'anon' }],
    ['sin vencimiento', { exp: undefined }],
  ])('%s: 401', async (_name, claims) => {
    const { call } = setup();
    expect((await call(uploadRequest(`Bearer ${await token(claims)}`))).status).toBe(401);
  });

  it('algoritmo HS256 o none: 401 (nunca la clave compartida)', async () => {
    const { call } = setup();
    for (const alg of ['HS256', 'none']) {
      const bad = await token({}, { alg });
      expect((await call(uploadRequest(`Bearer ${bad}`))).status).toBe(401);
    }
  });

  it('usuario sin rol del panel: 403', async () => {
    const { call, objects, hasPermission } = setup();
    for (const app_metadata of [{}, { role: 'editor' }, null]) {
      const response = await call(uploadRequest(`Bearer ${await token({ app_metadata })}`));
      expect(response.status).toBe(403);
    }
    expect(objects.size).toBe(0);
    expect(hasPermission).not.toHaveBeenCalled();
  });

  it('el administrador no consulta permisos (pasa por su rol)', async () => {
    const { call, hasPermission } = setup();
    expect((await call(uploadRequest(`Bearer ${await token()}`))).status).toBe(201);
    expect(hasPermission).not.toHaveBeenCalled();
  });

  it('el rol en user_metadata (lo edita el propio usuario) no cuenta: 403', async () => {
    const { call } = setup();
    const sneaky = await token({ app_metadata: {}, user_metadata: { role: 'admin' } });
    expect((await call(uploadRequest(`Bearer ${sneaky}`))).status).toBe(403);
  });
});

describe('POST /api/fotos: archivos', () => {
  it('más de 2 MB: 413', async () => {
    const { call, objects } = setup();
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set(WEBP);
    const response = await call(uploadRequest(`Bearer ${await token()}`, { full: big }));
    expect(response.status).toBe(413);
    expect(objects.size).toBe(0);
  });

  it('tipo falso (bytes de GIF declarados como WebP): 415', async () => {
    const { call, objects } = setup();
    const response = await call(uploadRequest(`Bearer ${await token()}`, { full: GIF }));
    expect(response.status).toBe(415);
    expect(objects.size).toBe(0);
  });

  it('foto y miniatura de tipos distintos: 415', async () => {
    const { call } = setup();
    const response = await call(uploadRequest(`Bearer ${await token()}`, { thumb: PNG }));
    expect(response.status).toBe(415);
  });

  it('PNG (Safari sin WebP): guarda .png con su tipo', async () => {
    const { call, objects } = setup();
    const response = await call(
      uploadRequest(`Bearer ${await token()}`, { full: PNG, thumb: PNG, fullType: 'image/png' }),
    );
    expect(await response.json()).toEqual({ path: `products/${PRODUCT}/${PHOTO_ID}.png` });
    expect(objects.get(`products/${PRODUCT}/${PHOTO_ID}-400.png`)?.contentType).toBe('image/png');
  });

  it('productId que no es un UUID (o intenta salir de la carpeta): 400', async () => {
    const { call, objects } = setup();
    for (const productId of ['abc', '../otros', `${PRODUCT}/../x`]) {
      const response = await call(uploadRequest(`Bearer ${await token()}`, { productId }));
      expect(response.status).toBe(400);
    }
    expect(objects.size).toBe(0);
  });

  it('si falla guardar la miniatura, borra la foto ya guardada', async () => {
    const { call, bucket, objects } = setup();
    vi.mocked(bucket.put)
      .mockImplementationOnce(async (key, value, options) => {
        objects.set(key, { bytes: value, ...options.httpMetadata });
      })
      .mockRejectedValueOnce(new Error('R2 caído'));
    const response = await call(uploadRequest(`Bearer ${await token()}`));
    expect(response.status).toBe(500);
    expect(objects.size).toBe(0);
  });
});

describe('DELETE /api/fotos', () => {
  it('administrador: borra la foto y su miniatura', async () => {
    const { call, objects } = setup();
    await call(uploadRequest(`Bearer ${await token()}`));
    const response = await call(deleteRequest(`Bearer ${await token()}`, PATH));
    expect(response.status).toBe(200);
    expect(objects.size).toBe(0);
  });

  it('sin sesión: 401 y no borra', async () => {
    const { call, objects } = setup();
    await call(uploadRequest(`Bearer ${await token()}`));
    expect((await call(deleteRequest(null, PATH))).status).toBe(401);
    expect(objects.size).toBe(2);
  });

  it.each([
    `products/${PRODUCT}/../../otra.webp`,
    `otra-carpeta/${PRODUCT}/${PHOTO_ID}.webp`,
    `products/${PRODUCT}/${PHOTO_ID}.gif`,
    `products/${PRODUCT}`,
    '',
  ])('ruta fuera de products/ o mal formada (%s): 400', async (path) => {
    const { call, bucket } = setup();
    expect((await call(deleteRequest(`Bearer ${await token()}`, path))).status).toBe(400);
    expect(bucket.delete).not.toHaveBeenCalled();
  });
});

describe('otros métodos y lectura local', () => {
  it('GET /api/fotos: 405', async () => {
    const { call } = setup();
    const response = await call(new Request('https://motorepuestoscanos.com/api/fotos'));
    expect(response.status).toBe(405);
  });

  it('en producción (sin LOCAL_IMAGES_FALLBACK) no sirve fotos: 404', async () => {
    const { call } = setup();
    const response = await call(new Request(`https://motorepuestoscanos.com/api/fotos/${PATH}`));
    expect(response.status).toBe(404);
  });

  it('en desarrollo sirve la foto del R2 simulado o redirige a la publicada', async () => {
    const { call } = setup({ LOCAL_IMAGES_FALLBACK: 'https://img.ejemplo.com/' });
    await call(uploadRequest(`Bearer ${await token()}`));
    const local = await call(new Request(`http://localhost/api/fotos/${THUMB}`));
    expect(local.status).toBe(200);
    expect(local.headers.get('Content-Type')).toBe('image/webp');
    const other = `products/${PRODUCT}/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp`;
    const missing = await call(new Request(`http://localhost/api/fotos/${other}`));
    expect(missing.status).toBe(302);
    expect(missing.headers.get('Location')).toBe(`https://img.ejemplo.com/${other}`);
  });
});

describe('createJwksSource', () => {
  const response = () => new Response(JSON.stringify({ keys: [{ kid: 'k' }] }));

  it('pide las claves a Supabase una vez y las reutiliza', async () => {
    const fetchImpl = vi.fn(async () => response());
    const source = createJwksSource(`${SUPABASE_URL}/`, fetchImpl);
    await source();
    expect(await source()).toEqual([{ kid: 'k' }]);
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(fetchImpl).toHaveBeenCalledWith(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`);
  });

  it('refresh no las vuelve a pedir si se pidieron hace muy poco (un kid inventado no satura)', async () => {
    const fetchImpl = vi.fn(async () => response());
    const source = createJwksSource(SUPABASE_URL, fetchImpl, 600_000, 30_000);
    await source();
    await source({ refresh: true });
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it('si Supabase falla, lanza el error (la subida responde 401)', async () => {
    const source = createJwksSource(SUPABASE_URL, async () => new Response('', { status: 503 }));
    await expect(source()).rejects.toThrow('503');
  });
});

describe('/api/fotos: empleados (permiso consultado en Supabase)', () => {
  const employee = () => token({ app_metadata: { role: 'employee' } });

  it('con «fotos.editar» sube la foto, consultando con su propio token', async () => {
    const { call, objects, hasPermission } = setup({}, { 'fotos.editar': 'yes' });
    const jwt = await employee();
    const response = await call(uploadRequest(`Bearer ${jwt}`));
    expect(response.status).toBe(201);
    expect(objects.has(PATH)).toBe(true);
    expect(hasPermission).toHaveBeenCalledWith(jwt, 'fotos.editar');
  });

  it('sin «fotos.editar» no sube nada: 403', async () => {
    const { call, objects } = setup({}, { 'productos.eliminar': 'yes' });
    expect((await call(uploadRequest(`Bearer ${await employee()}`))).status).toBe(403);
    expect(objects.size).toBe(0);
  });

  it('si Supabase no responde: 503 y no sube nada', async () => {
    const { call, objects } = setup({}, { 'fotos.editar': 'error' });
    expect((await call(uploadRequest(`Bearer ${await employee()}`))).status).toBe(503);
    expect(objects.size).toBe(0);
  });

  it('borrar: vale «fotos.editar» o «productos.eliminar» (al eliminar un producto se borra su foto)', async () => {
    for (const permissions of [
      { 'fotos.editar': 'yes' },
      { 'productos.eliminar': 'yes' },
    ] as const) {
      const { call, objects } = setup({}, permissions);
      objects.set(PATH, { bytes: WEBP.buffer, contentType: 'image/webp', cacheControl: '' });
      const response = await call(deleteRequest(`Bearer ${await employee()}`, PATH));
      expect(response.status).toBe(200);
      expect(objects.has(PATH)).toBe(false);
    }
  });

  it('borrar sin ninguno de los dos: 403 y la foto queda', async () => {
    const { call, objects } = setup({}, { 'productos.publicar': 'yes' });
    objects.set(PATH, { bytes: WEBP.buffer, contentType: 'image/webp', cacheControl: '' });
    expect((await call(deleteRequest(`Bearer ${await employee()}`, PATH))).status).toBe(403);
    expect(objects.has(PATH)).toBe(true);
  });
});

describe('createPermissionChecker', () => {
  it('llama a rpc/has_permission con la clave publicable y el token del empleado', async () => {
    const fetchImpl = vi.fn(async () => Response.json(true));
    const check = createPermissionChecker(`${SUPABASE_URL}/`, 'sb_publishable_x', fetchImpl);
    expect(await check('token-1', 'fotos.editar')).toBe('yes');
    expect(fetchImpl).toHaveBeenCalledWith(`${SUPABASE_URL}/rest/v1/rpc/has_permission`, {
      method: 'POST',
      headers: {
        apikey: 'sb_publishable_x',
        Authorization: 'Bearer token-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_module: 'fotos.editar' }),
    });
  });

  it('false → no; error HTTP, red o respuesta rara → error; sin clave → error', async () => {
    const make = (impl: () => Promise<Response>) =>
      createPermissionChecker(SUPABASE_URL, 'k', vi.fn(impl))('t', 'fotos.editar');
    expect(await make(async () => Response.json(false))).toBe('no');
    expect(await make(async () => new Response('x', { status: 500 }))).toBe('error');
    expect(await make(async () => Response.json('true'))).toBe('error');
    expect(
      await make(async () => {
        throw new Error('red');
      }),
    ).toBe('error');
    const fetchImpl = vi.fn();
    expect(
      await createPermissionChecker(SUPABASE_URL, undefined, fetchImpl)('t', 'fotos.editar'),
    ).toBe('error');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
