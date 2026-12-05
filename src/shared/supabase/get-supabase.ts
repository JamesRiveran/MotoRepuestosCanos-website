import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type AppSupabaseClient = SupabaseClient<Database>;

let pending: Promise<AppSupabaseClient> | null = null;

/**
 * Cliente único de Supabase. La librería pesa casi la mitad del sitio, así que no entra en el
 * paquete inicial: se descarga y se crea la primera vez que un service lo pide (las páginas se
 * pintan sin esperarla). Si la descarga falla, el siguiente intento la vuelve a pedir.
 */
export function getSupabase(): Promise<AppSupabaseClient> {
  pending ??= import('./client')
    .then((m) => m.supabase)
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
