// Primero: lee el enlace de autenticación antes de que el cliente lo borre de la URL
import './auth-callback';
import { createClient } from '@supabase/supabase-js';
import { env } from '@/shared/config';
import type { Database } from './database.types';

/** Cliente único de Supabase. Solo lo usan los services/ de cada módulo. */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});
