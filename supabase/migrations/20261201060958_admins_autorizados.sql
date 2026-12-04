-- Lista de correos autorizados como administradores (esquema privado: no se expone en la API)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.admin_emails (
  email extensions.citext primary key,
  added_at timestamptz not null default now()
);
revoke all on private.admin_emails from public, anon, authenticated;

insert into private.admin_emails (email) values
  ('picadof202@gmail.com'),
  ('james.rivera.nunez@gmail.com');

-- Asigna app_metadata.role = 'admin' solo cuando el correo está confirmado y en la lista
create or replace function private.assign_admin_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from private.admin_emails a where a.email = new.email::extensions.citext) then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb;
  end if;
  return new;
end $$;
revoke all on function private.assign_admin_role() from public, anon, authenticated;

create trigger trg_assign_admin_role
  before insert or update of email_confirmed_at, email on auth.users
  for each row execute function private.assign_admin_role();
