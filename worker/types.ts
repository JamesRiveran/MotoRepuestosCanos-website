/*
 * Tipos mínimos del entorno del Worker. Se escriben a mano (solo lo que se usa de R2 y de los
 * archivos estáticos) para no agregar @cloudflare/workers-types; las pruebas los simulan.
 */

/** Lo que se usa del binding de R2. */
export type ImagesBucket = {
  put(
    key: string,
    value: ArrayBuffer,
    options: { httpMetadata: { contentType: string; cacheControl: string } },
  ): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
  get(key: string): Promise<{
    body: ReadableStream;
    httpMetadata?: { contentType?: string; cacheControl?: string };
  } | null>;
};

/** Binding de los archivos estáticos (dist/): la SPA y sus archivos. */
export type AssetsFetcher = { fetch(request: Request): Promise<Response> };

export type Env = {
  ASSETS: AssetsFetcher;
  PRODUCT_IMAGES: ImagesBucket;
  /** URL pública de Supabase (wrangler.jsonc): emisor de los JWT y dirección de sus claves. */
  SUPABASE_URL: string;
  /**
   * Clave publicable de Supabase (wrangler.jsonc; pública, la misma del sitio). Con ella y el token
   * del empleado se consulta has_permission. Sin ella, un empleado no puede subir fotos (503).
   */
  SUPABASE_PUBLISHABLE_KEY?: string;
  /**
   * Solo en desarrollo y pruebas locales (`wrangler dev --var`): habilita GET /api/fotos/<ruta>
   * para ver las fotos del R2 simulado; si la foto no está, redirige a esta dirección + la ruta.
   * En producción no se define y las fotos se leen solo por img.motorepuestoscanos.com.
   */
  LOCAL_IMAGES_FALLBACK?: string;
};

/** Clave pública de un JWKS (solo los campos que se usan). */
export type PublicJwk = JsonWebKey & { kid?: string; alg?: string };

/** Fuente de las claves públicas de Supabase; `refresh` fuerza pedirlas de nuevo. */
export type JwksSource = (options?: { refresh?: boolean }) => Promise<PublicJwk[]>;

/** Módulos del panel que el Worker consulta. */
export type PhotoModule = 'fotos.editar' | 'productos.eliminar';

/** ¿Tiene el empleado (por su token) este módulo? 'error' si Supabase no respondió bien. */
export type PermissionChecker = (
  token: string,
  module: PhotoModule,
) => Promise<'yes' | 'no' | 'error'>;

export type Deps = {
  jwks: JwksSource;
  hasPermission: PermissionChecker;
  /** Hora actual en segundos (para `exp`). */
  now: () => number;
  /** Identificador nuevo para el nombre de la foto. */
  randomId: () => string;
};
