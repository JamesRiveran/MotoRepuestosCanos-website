-- Función creada por Supabase al activar «Enable RLS on new tables automatically».
-- Se quita de la API pública (el trigger de eventos sigue funcionando).
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
