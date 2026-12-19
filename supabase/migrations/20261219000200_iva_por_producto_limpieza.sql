-- IVA por producto (requerimientos v2.15), migración 2 de 2. Se aplica después de publicar el sitio
-- que guarda con precio sin IVA y tarifa: quita el puente de la migración 1 (la firma anterior de
-- admin_save_product, que recibía el precio final). El respaldo private.precios_respaldo_v2_15 se
-- conserva hasta que el usuario apruebe borrarlo.
-- Reversa: supabase/rollback/20261219000200_iva_por_producto_limpieza.sql

drop function public.admin_save_product(uuid, text, text, text, numeric, numeric, boolean, text,
  text[], text, uuid[], text[]);
