-- Reversa de 20261218200100_empleados_y_permisos.sql. Aplicar después de revertir la 3.
-- Antes: retirar a todos los empleados con la Edge Function (acción «retirar»), para que no queden
-- cuentas con rol employee en Auth. Si quedara alguna, sin estas tablas no puede hacer nada (las
-- políticas vuelven a is_admin()), pero conviene borrarla.
drop trigger if exists trg_keep_employee_role on auth.users;
drop function if exists private.keep_employee_role();
drop trigger if exists trg_staff_password_changed on auth.users;
drop function if exists private.clear_must_change_password();
drop function if exists public.admin_set_staff_modules(uuid, public.panel_module[]);
drop function if exists public.admin_list_staff();
drop function if exists public.is_admin_email(text);
drop function if exists public.has_permission(public.panel_module);
drop table if exists public.staff_permissions;
drop table if exists public.staff_members;
drop type if exists public.panel_module;
