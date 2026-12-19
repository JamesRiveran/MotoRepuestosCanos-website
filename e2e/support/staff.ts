import { createClient, FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';

/*
 * Empleados de prueba (roles del panel, v2.14). Se crean con contraseña temporal por la Edge
 * Function panel-accesos (nunca por invitación: no se mandan correos a direcciones inventadas) y
 * su correo empieza con E2E_STAFF_PREFIX para reconocerlos y borrarlos siempre al terminar.
 */
export const E2E_STAFF_PREFIX = 'e2e-empleado-';

export const testStaffEmail = (tag: string) =>
  `${E2E_STAFF_PREFIX}${tag}-${Date.now()}@example.com`;

type Credentials = { email: string; password: string };

/** Cliente de Supabase con la sesión de una cuenta (sin guardar nada en disco). */
export async function signedClient(credentials: Credentials): Promise<SupabaseClient> {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY');
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await client.auth.signInWithPassword(credentials);
  if (error) throw error;
  return client;
}

async function callFunction<T>(client: SupabaseClient, body: object): Promise<T> {
  const { data, error } = await client.functions.invoke<T>('panel-accesos', { body });
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    throw new Error(`panel-accesos HTTP ${response.status}: ${await response.text()}`);
  }
  if (error) throw error;
  return data as T;
}

/**
 * ¿Están aplicadas las migraciones de roles y desplegada la función? Si no, las pruebas de roles
 * se omiten (devuelve el motivo) en vez de fallar.
 */
export async function rolesNotReady(admin: Credentials): Promise<string | null> {
  const client = await signedClient(admin);
  try {
    const { error } = await client.rpc('admin_list_staff');
    if (error) return `Migraciones de roles sin aplicar (admin_list_staff: ${error.code}).`;
    const { error: fnError } = await client.functions.invoke('panel-accesos', {
      body: { action: 'desconocida' },
    });
    if (!(fnError instanceof FunctionsHttpError))
      return 'Edge Function panel-accesos sin desplegar.';
    const status = (fnError.context as Response).status;
    return status === 400 ? null : `Edge Function panel-accesos no responde (HTTP ${status}).`;
  } finally {
    await client.auth.signOut();
  }
}

/** Crea un empleado de prueba con contraseña temporal y le deja estos módulos. */
export async function createTestEmployee(
  admin: Credentials,
  tag: string,
  modules: string[],
): Promise<{ userId: string; email: string; temporaryPassword: string }> {
  const email = testStaffEmail(tag);
  const client = await signedClient(admin);
  try {
    const created = await callFunction<{ userId: string; temporaryPassword: string }>(client, {
      action: 'crear',
      email,
      displayName: `Prueba E2E ${tag}`,
      mode: 'temporal',
    });
    const { error } = await client.rpc('admin_set_staff_modules', {
      p_user_id: created.userId,
      p_modules: modules,
    });
    if (error) throw error;
    return { userId: created.userId, email, temporaryPassword: created.temporaryPassword };
  } finally {
    await client.auth.signOut();
  }
}

/**
 * Red de seguridad: retira (borra la cuenta) a todo empleado cuyo correo empiece con `prefix`
 * (por omisión, cualquiera de prueba), aunque una prueba haya fallado a medias. Cada archivo de
 * pruebas usa su propio prefijo (por ejemplo `testStaffEmail('roles-ui')`) para no retirar a los
 * empleados que otro está usando en paralelo. Devuelve cuántos retiró.
 */
export async function deleteLeftoverTestEmployees(
  admin: Credentials,
  prefix: string = E2E_STAFF_PREFIX,
): Promise<number> {
  const client = await signedClient(admin);
  try {
    const { data, error } = await client.rpc('admin_list_staff');
    if (error) throw error;
    const leftovers = (data as { user_id: string; email: string }[]).filter((row) =>
      row.email.startsWith(prefix),
    );
    for (const row of leftovers) {
      await callFunction(client, { action: 'retirar', userId: row.user_id });
    }
    return leftovers.length;
  } finally {
    await client.auth.signOut();
  }
}

/** Retira solo a este empleado de prueba (sin tocar los de otras pruebas que corren en paralelo). */
export async function deleteTestEmployee(admin: Credentials, userId: string): Promise<void> {
  const client = await signedClient(admin);
  try {
    await callFunction(client, { action: 'retirar', userId }).catch((error: unknown) => {
      // Ya retirado (por ejemplo, por la red de seguridad de otra prueba): nada que hacer
      if (!String(error).includes('HTTP 404')) throw error;
    });
  } finally {
    await client.auth.signOut();
  }
}
