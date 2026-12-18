import type { PermissionChecker, PhotoModule } from './types';

/*
 * Permisos de un empleado para las fotos (requerimientos v2.14). No van en el JWT: se consultan en
 * Supabase (rpc has_permission) con el token del propio empleado y la clave publicable, así que
 * quitarle un permiso o desactivarlo vale en la solicitud siguiente. Agrega unos 100 ms por subida,
 * solo a empleados; el administrador pasa por su rol, como antes.
 */
export function createPermissionChecker(
  supabaseUrl: string,
  publishableKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): PermissionChecker {
  const url = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/has_permission`;
  return async (token, module) => {
    if (!publishableKey) return 'error';
    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_module: module }),
      });
      if (!response.ok) return 'error';
      const value: unknown = await response.json();
      return value === true ? 'yes' : value === false ? 'no' : 'error';
    } catch {
      return 'error';
    }
  };
}

/** Sí si tiene alguno de los módulos; error si no pudo saberse y ninguno dio sí. */
export async function employeeMay(
  check: PermissionChecker,
  token: string,
  modules: readonly PhotoModule[],
): Promise<'yes' | 'no' | 'error'> {
  let failed = false;
  for (const module of modules) {
    const verdict = await check(token, module);
    if (verdict === 'yes') return 'yes';
    if (verdict === 'error') failed = true;
  }
  return failed ? 'error' : 'no';
}
