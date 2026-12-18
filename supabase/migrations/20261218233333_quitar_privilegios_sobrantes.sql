-- Roles del panel, migración 1 de 3 (aprobada el 18 de diciembre de 2026 dentro del paquete).
-- anon y authenticated tenían TRUNCATE, TRIGGER, REFERENCES y MAINTAIN sobre las tablas públicas
-- (los da por omisión el esquema public de Supabase). TRUNCATE ignora RLS: vaciaría una tabla
-- completa. PostgREST no lo expone, pero con empleados en el panel se cierra igual.
-- No cambia SELECT, INSERT, UPDATE ni DELETE (RLS sigue decidiendo quién hace qué) ni service_role.
-- Reversa: supabase/rollback/20261218200000_quitar_privilegios_sobrantes.sql

revoke truncate, trigger, references, maintain on all tables in schema public from anon, authenticated;

-- Lo mismo para las tablas que se creen en el futuro (privilegios por omisión del dueño, postgres).
alter default privileges for role postgres in schema public
  revoke truncate, trigger, references, maintain on tables from anon, authenticated;
