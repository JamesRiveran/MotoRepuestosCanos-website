-- Roles del panel, migración 2 de 3 (requerimientos v2.14, diseño aprobado el 18 de diciembre de
-- 2026 con las decisiones D1 a D5). Solo agrega: no cambia nada de lo que ya existe.
--
-- - Administrador: app_metadata.role = 'admin' (igual que hoy, por private.admin_emails). Puede todo.
-- - Empleado: app_metadata.role = 'employee', lo pone la Edge Function panel-accesos al crear la
--   cuenta. Puede solo los módulos que el administrador le activa (staff_permissions).
-- - La autorización de un empleado se decide aquí, en cada consulta (has_permission): quitar un
--   permiso o desactivar a alguien vale de inmediato, sin esperar a que venza su JWT.
-- Reversa: supabase/rollback/20261218200100_empleados_y_permisos.sql (antes, retirar a los empleados
-- con la Edge Function).

-- 1) Módulos del panel. «Accesos» no es un módulo: es solo del administrador.
create type public.panel_module as enum (
  'productos.ver',
  'existencias.ver',
  'productos.editar',
  'fotos.editar',
  'productos.publicar',
  'productos.eliminar'
);

-- 2) Empleados (D5: nombre visible; el correo está en auth.users).
create table public.staff_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  active boolean not null default true,
  -- Alta con contraseña temporal: hasta que la cambie no puede hacer nada (has_permission = false).
  must_change_password boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index staff_members_created_by_idx on public.staff_members (created_by);

-- 3) Permisos: una fila por módulo activado.
create table public.staff_permissions (
  user_id uuid not null references public.staff_members (user_id) on delete cascade,
  module public.panel_module not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, module)
);
create index staff_permissions_granted_by_idx on public.staff_permissions (granted_by);

-- 4) Lectura: el empleado ve solo lo suyo (para que el panel sepa qué mostrar); el administrador,
--    todo. Nadie escribe directo: solo las funciones de abajo y la Edge Function (clave secreta).
alter table public.staff_members enable row level security;
alter table public.staff_permissions enable row level security;

revoke all on public.staff_members, public.staff_permissions from anon, authenticated;
grant select on public.staff_members, public.staff_permissions to authenticated;
grant select, insert, update, delete on public.staff_members, public.staff_permissions to service_role;

create policy "lee lo propio o administrador" on public.staff_members
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "lee lo propio o administrador" on public.staff_permissions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- 5) ¿Puede quien llama usar este módulo? Administrador: siempre. Empleado: si está activo, ya
--    cambió la contraseña temporal y tiene el módulo. Visitante: nunca.
create function public.has_permission(p_module public.panel_module)
returns boolean
language sql stable security definer set search_path = '' as $$
  select (select public.is_admin())
      or exists (
           select 1
             from public.staff_members s
             join public.staff_permissions p on p.user_id = s.user_id
            where s.user_id = (select auth.uid())
              and s.active
              and not s.must_change_password
              and p.module = p_module
         )
$$;

revoke execute on function public.has_permission(public.panel_module) from public;
-- anon la necesita porque las políticas de lectura de productos la evalúan (siempre da false).
grant execute on function public.has_permission(public.panel_module) to anon, authenticated;

-- 6) Al cambiar la contraseña (Auth actualiza encrypted_password) se levanta la obligación. Lo hace
--    el servidor: el panel solo lleva a la pantalla de cambiarla.
create function private.clear_must_change_password()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.encrypted_password is distinct from old.encrypted_password then
    update public.staff_members set must_change_password = false
     where user_id = new.id and must_change_password;
  end if;
  return new;
end $$;

revoke execute on function private.clear_must_change_password() from public;

create trigger trg_staff_password_changed
  after update of encrypted_password on auth.users
  for each row execute function private.clear_must_change_password();

-- 6b) El rol de empleado no se pierde: Supabase Auth reescribe raw_app_meta_data al iniciar sesión
--     (por eso existe la migración 20261205033321 para el administrador). Si a una cuenta con
--     ficha de empleado le falta el rol, se le vuelve a poner. Nunca reemplaza otro rol: los
--     disparadores corren por orden alfabético y trg_assign_admin_role va antes.
create function private.keep_employee_role()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') = ''
     and exists (select 1 from public.staff_members s where s.user_id = new.id) then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || '{"role":"employee"}'::jsonb;
  end if;
  return new;
end $$;

revoke execute on function private.keep_employee_role() from public;

create trigger trg_keep_employee_role
  before update of raw_app_meta_data on auth.users
  for each row execute function private.keep_employee_role();

-- 7) Lista de empleados para «Accesos» (solo administrador): correo y último ingreso vienen de Auth.
create function public.admin_list_staff()
returns table (
  user_id uuid,
  email text,
  display_name text,
  active boolean,
  must_change_password boolean,
  last_sign_in_at timestamptz,
  created_at timestamptz,
  modules public.panel_module[]
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Solo el administrador puede ver los accesos.' using errcode = '42501';
  end if;
  return query
    select s.user_id, u.email::text, s.display_name, s.active, s.must_change_password,
           u.last_sign_in_at, s.created_at,
           coalesce(array_agg(p.module order by p.module) filter (where p.module is not null),
                    '{}')
      from public.staff_members s
      join auth.users u on u.id = s.user_id
      left join public.staff_permissions p on p.user_id = s.user_id
     group by s.user_id, u.email, u.last_sign_in_at
     order by s.display_name, u.email;
end $$;

revoke execute on function public.admin_list_staff() from public, anon;
grant execute on function public.admin_list_staff() to authenticated;

-- 8) Activar y desactivar módulos (solo administrador). Deja exactamente los módulos recibidos.
--    D4: cualquier módulo requiere «productos.ver», así que se agrega solo si falta.
create function public.admin_set_staff_modules(p_user_id uuid, p_modules public.panel_module[])
returns public.panel_module[]
language plpgsql security definer set search_path = '' as $$
declare
  v_modules public.panel_module[];
begin
  if not (select public.is_admin()) then
    raise exception 'Solo el administrador puede cambiar los accesos.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.staff_members where user_id = p_user_id) then
    raise exception 'El empleado no existe.' using errcode = 'P0002';
  end if;

  select coalesce(array_agg(distinct m order by m), '{}') into v_modules
    from unnest(coalesce(p_modules, '{}')) m;
  if cardinality(v_modules) > 0 and not ('productos.ver' = any (v_modules)) then
    v_modules := array_prepend('productos.ver'::public.panel_module, v_modules);
  end if;

  delete from public.staff_permissions
   where user_id = p_user_id and not (module = any (v_modules));
  insert into public.staff_permissions (user_id, module, granted_by)
  select p_user_id, m, (select auth.uid()) from unnest(v_modules) m
  on conflict (user_id, module) do nothing;

  return v_modules;
end $$;

revoke execute on function public.admin_set_staff_modules(uuid, public.panel_module[]) from public, anon;
grant execute on function public.admin_set_staff_modules(uuid, public.panel_module[]) to authenticated;

-- 9) Para la Edge Function (solo con la clave secreta): ¿el correo es de un administrador? Un
--    correo de private.admin_emails nunca se crea como empleado (el disparador le daría rol admin).
create function public.is_admin_email(p_email text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admin_emails a where lower(a.email::text) = lower(btrim(p_email)))
$$;

revoke execute on function public.is_admin_email(text) from public, anon, authenticated;
grant execute on function public.is_admin_email(text) to service_role;
