-- Reversa de 20261219044758_iva_por_producto_limpieza.sql: devuelve el puente de la migración 1
-- (la firma anterior de admin_save_product, que recibe el precio final y lo convierte a precio sin
-- IVA con la tarifa del producto). Aplicar antes de revertir la migración 1.

create function public.admin_save_product(
  p_id uuid, p_sku text, p_name text, p_description text, p_price numeric, p_stock numeric,
  p_is_active boolean, p_size text, p_colors text[], p_image_path text, p_category_ids uuid[],
  p_tag_names text[])
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_rate numeric := coalesce((select p.tax_rate from public.products p where p.id = p_id), 13);
begin
  return public.admin_save_product(
    p_id, p_sku, p_name, p_description, round(p_price / (1 + v_rate / 100), 4), v_rate, p_stock,
    p_is_active, p_size, p_colors, p_image_path, p_category_ids, p_tag_names);
end $$;

revoke execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric,
  boolean, text, text[], text, uuid[], text[]) from public, anon;
grant execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric,
  boolean, text, text[], text, uuid[], text[]) to authenticated;
