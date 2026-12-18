// Edge Function «panel-accesos» (Deno, Supabase). La lógica está en handler.ts; aquí solo se arma
// el acceso a Supabase con la clave secreta que Supabase pone por omisión en las funciones
// (SUPABASE_SECRET_KEYS, la de nombre «default»). Se despliega con verify_jwt = false: la
// verificación de la plataforma solo entiende las claves heredadas; el JWT lo verifica handler.ts
// con getClaims (claves públicas del proyecto) y exige el rol de administrador.
import { createClient, type AuthError } from 'npm:@supabase/supabase-js@2';
import {
  generatePassword,
  handle,
  type AuthApiFailure,
  type Result,
  type StaffBackend,
} from './handler.ts';

const toFailure = (error: AuthError): AuthApiFailure => ({
  status: error.status ?? 500,
  code: error.code ?? null,
  message: error.message,
});

function result<T>(error: AuthError | null, value: T): Result<T> {
  return error ? { ok: false, failure: toFailure(error) } : { ok: true, value };
}

function backend(): StaffBackend {
  const secretKey = (
    JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>
  ).default;
  if (!secretKey) throw new Error('Falta la clave secreta «default» (SUPABASE_SECRET_KEYS).');
  const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    async verify(token) {
      const { data, error } = await admin.auth.getClaims(token);
      if (error || !data?.claims?.sub) return null;
      const role = (data.claims.app_metadata as { role?: unknown } | undefined)?.role;
      return { sub: data.claims.sub, role: typeof role === 'string' ? role : null };
    },
    async isAdminEmail(email) {
      const { data, error } = await admin.rpc('is_admin_email', { p_email: email });
      if (error) throw error;
      return data === true;
    },
    async findUserByEmail(email) {
      // Pocas cuentas: se recorren las páginas hasta encontrarla
      for (let page = 1; ; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) throw error;
        const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
        if (match) return { id: match.id };
        if (data.users.length < 1000) return null;
      }
    },
    async invite(email, displayName, redirectTo) {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo,
        data: { display_name: displayName },
      });
      return result(error, { id: data?.user?.id ?? '' });
    },
    async createWithPassword(email, password, displayName) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role: 'employee' },
        user_metadata: { display_name: displayName },
      });
      return result(error, { id: data?.user?.id ?? '' });
    },
    async setEmployeeRole(userId) {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        app_metadata: { role: 'employee' },
      });
      return result(error, null);
    },
    async insertStaff(row) {
      const { error } = await admin.from('staff_members').insert({
        user_id: row.userId,
        display_name: row.displayName,
        must_change_password: row.mustChangePassword,
        created_by: row.createdBy,
      });
      return !error;
    },
    async isStaff(userId) {
      const { data, error } = await admin
        .from('staff_members')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    },
    async setActive(userId, active) {
      const { data, error } = await admin
        .from('staff_members')
        .update({ active })
        .eq('user_id', userId)
        .select('user_id');
      return !error && data.length === 1;
    },
    async setBanned(userId, banned) {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        ban_duration: banned ? '876000h' : 'none',
      });
      return result(error, null);
    },
    async deleteUser(userId) {
      const { error } = await admin.auth.admin.deleteUser(userId);
      return result(error, null);
    },
  };
}

// Un cliente por instancia de la función (se reutiliza entre solicitudes)
let client: StaffBackend | null = null;

Deno.serve((request) =>
  handle(request, {
    backend: () => (client ??= backend()),
    newPassword: () => generatePassword((bytes) => crypto.getRandomValues(bytes)),
  }),
);
