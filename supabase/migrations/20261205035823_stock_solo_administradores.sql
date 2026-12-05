-- Fase 7, tarea 0 (opción A, aprobada el 5 de diciembre de 2026): el stock y la alerta de SKU
-- duplicados solo los lee un administrador. Hasta ahora una cuenta con sesión sin rol podía leer
-- stock y stock_status (privilegios de columna de authenticated) y consultar admin_duplicate_skus.

-- 1) authenticated lee las mismas columnas que el visitante (todas menos stock y stock_status).
--    Un revoke por columna no basta mientras exista el permiso sobre toda la tabla, así que se quita
--    y se concede columna por columna. Crear, modificar y borrar no cambian: RLS ya los limita a
--    administradores (y modificar stock no requiere leerlo).
revoke select on public.products from authenticated;
grant select (id, sku, name, description, price, image_path, is_active, created_at, updated_at,
              size, colors)
  on public.products to authenticated;

-- 2) Lectura de productos para el panel, con stock. Falla con error de permisos si quien llama no es
--    administrador. Devuelve filas de products, así que PostgREST permite filtrar, ordenar, paginar,
--    contar e incluir relaciones (categorías, etiquetas) sobre el resultado.
create function public.admin_products()
returns setof public.products
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Solo los administradores pueden leer el inventario.' using errcode = '42501';
  end if;
  return query select * from public.products;
end $$;

revoke execute on function public.admin_products() from public, anon;
grant execute on function public.admin_products() to authenticated;

-- 3) Alerta de SKU duplicados: sin filas para quien no es administrador.
create or replace view public.admin_duplicate_skus with (security_invoker = true) as
  select lower(p.sku) as sku, count(*) as total, array_agg(p.id order by p.created_at) as product_ids
  from public.products p
  where (select public.is_admin())
  group by lower(p.sku)
  having count(*) > 1;
