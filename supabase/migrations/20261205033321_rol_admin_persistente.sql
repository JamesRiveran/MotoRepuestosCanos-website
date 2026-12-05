-- El rol de administrador se perdía: el disparador lo agregaba al confirmar el correo, pero Supabase
-- Auth vuelve a escribir raw_app_meta_data después (al iniciar sesión) y el disparador no escuchaba
-- esa columna. Ahora también se ejecuta cuando cambia raw_app_meta_data, así que el rol se vuelve
-- a aplicar cada vez que Auth la reescribe. La función private.assign_admin_role() no cambia.
drop trigger if exists trg_assign_admin_role on auth.users;

create trigger trg_assign_admin_role
  before insert or update of email_confirmed_at, email, raw_app_meta_data on auth.users
  for each row execute function private.assign_admin_role();

-- Cuentas ya confirmadas que están en la lista y perdieron el rol: se les vuelve a asignar.
update auth.users u
   set raw_app_meta_data = coalesce(u.raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
 where u.email_confirmed_at is not null
   and coalesce(u.raw_app_meta_data ->> 'role', '') <> 'admin'
   and exists (select 1 from private.admin_emails a where lower(a.email::text) = lower(u.email));
