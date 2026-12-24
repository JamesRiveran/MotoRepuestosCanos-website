// Primero: lee el enlace de autenticación antes de que el cliente lo borre de la URL
import './auth-callback';
import { createClient } from '@supabase/supabase-js';
import { env, REQUEST_TIMEOUT_MS } from '@/shared/config';
import type { Database } from './database.types';
import { fetchWithTimeout } from './fetch-with-timeout';

/**
 * Cliente único de Supabase. Solo lo usan los services/ de cada módulo.
 *
 * Cada pedido tiene tiempo máximo y los reintentos son solo los de TanStack (uno). La librería
 * también reintentaba sola las lecturas (3 veces, con 1, 2 y 4 s de espera), y sumadas a las de
 * TanStack una lectura que fallaba tardaba ~15 s en mostrar el error (AV3, 24-dic).
 */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
  auth: { persistSession: true, autoRefreshToken: true },
  global: { fetch: fetchWithTimeout(REQUEST_TIMEOUT_MS) },
  db: { retry: false },
});
