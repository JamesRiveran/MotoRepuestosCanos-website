import { createJwksSource } from './auth';
import { handleRequest } from './handler';
import type { Deps, Env } from './types';

/*
 * Worker del sitio (Cloudflare Workers con archivos estáticos). wrangler.jsonc lo ejecuta primero
 * solo en /api/* (`run_worker_first`); todo lo demás —la SPA, su fallback a index.html y _headers—
 * lo sirve Cloudflare directo desde dist/ sin pasar por aquí ni contar como solicitud del Worker.
 */

let jwks: Deps['jwks'] | null = null;

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    // Una sola copia de las claves por instancia del Worker (se reutiliza entre solicitudes)
    jwks ??= createJwksSource(env.SUPABASE_URL);
    return handleRequest(request, env, {
      jwks,
      now: () => Math.floor(Date.now() / 1000),
      randomId: () => crypto.randomUUID(),
    });
  },
};
