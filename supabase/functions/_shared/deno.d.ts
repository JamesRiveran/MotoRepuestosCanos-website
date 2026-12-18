/*
 * Tipos mínimos para revisar las Edge Functions con tsc (npm run typecheck) sin instalar Deno.
 * En Supabase corre Deno, que trae los suyos; este archivo no se despliega (no lo importa nadie).
 */
declare namespace Deno {
  const env: { get(name: string): string | undefined };
  function serve(handler: (request: Request) => Response | Promise<Response>): unknown;
}

// Deno importa paquetes de npm con el prefijo «npm:»; para tsc son los mismos de node_modules.
declare module 'npm:@supabase/supabase-js@2' {
  export * from '@supabase/supabase-js';
}
