-- Corrige la comparación: con search_path vacío, citext se comparaba como text (sensible a mayúsculas)
create or replace function private.assign_admin_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from private.admin_emails a where lower(a.email::text) = lower(new.email)) then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb;
  end if;
  return new;
end $$;
revoke all on function private.assign_admin_role() from public, anon, authenticated;
