import { createClient } from '@supabase/supabase-js';
import { env } from '@/shared/config';
import type { Database } from './database.types';

/** Cliente único de Supabase. Solo lo usan los services/ de cada módulo. */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});
