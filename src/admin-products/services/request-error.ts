import { AdminRequestError } from '../model';

/** Convierte un error de Supabase (PostgREST o Storage) en AdminRequestError. */
export function toRequestError(
  action: string,
  error: { code?: string; message?: string; name?: string },
) {
  const isNetwork = !error.code && /fetch|network/i.test(`${error.name} ${error.message}`);
  return new AdminRequestError(action, isNetwork ? 'network' : error.code, error.message);
}
