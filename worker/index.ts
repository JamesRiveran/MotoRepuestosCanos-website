import { createJwksSource } from './auth';
import { handleRequest } from './handler';
import { createPermissionChecker } from './permissions';
import type { Deps, Env } from './types';

/*
 * Worker del sitio (Cloudflare Workers con archivos estáticos). wrangler.jsonc lo ejecuta primero
 * en /api/* (`run_worker_first`) y, con `not_found_handling: "none"`, en lo que no es un archivo
 * de dist/ (las páginas de la SPA y los archivos inexistentes, ver handler.ts). Los archivos que
 * existen (con _headers) los sirve Cloudflare directo, sin pasar por aquí.
 */

let jwks: Deps['jwks'] | null = null;
let hasPermission: Deps['hasPermission'] | null = null;

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    // Una sola copia de las claves por instancia del Worker (se reutiliza entre solicitudes)
    jwks ??= createJwksSource(env.SUPABASE_URL);
    hasPermission ??= createPermissionChecker(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY);
    return handleRequest(request, env, {
      jwks,
      hasPermission,
      now: () => Math.floor(Date.now() / 1000),
      randomId: () => crypto.randomUUID(),
    });
  },
};
