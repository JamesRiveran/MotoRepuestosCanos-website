-- Reversa de 20261218200000_quitar_privilegios_sobrantes.sql: devuelve los privilegios exactamente
-- como estaban el 18-dic. Aplicar después de revertir la 2 (y la 3).
-- En products, REFERENCES era por columna (todas, incluidas stock y stock_status): se devuelve sobre
-- la tabla, que tiene el mismo efecto. anon no tenía nada sobre la vista admin_duplicate_skus.
grant truncate, trigger, references, maintain
  on public.categories, public.product_categories, public.product_tags, public.products, public.tags
  to anon, authenticated;
grant truncate, trigger, references, maintain on public.admin_duplicate_skus to authenticated;

alter default privileges for role postgres in schema public
  grant truncate, trigger, references, maintain on tables to anon, authenticated;
