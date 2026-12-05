-- Fase 7: filtro por categoría en el panel. PostgREST no permite filtrar por relaciones embebidas
-- sobre el resultado de una función (error «column pgrst_call.category_id does not exist»), así que
-- el filtro por categoría pasa a ser un parámetro de admin_products(). Sin parámetro (o null)
-- devuelve todos los productos, igual que antes. Mismos permisos y verificación de administrador.
drop function public.admin_products();

create function public.admin_products(category_ids uuid[] default null)
returns setof public.products
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Solo los administradores pueden leer el inventario.' using errcode = '42501';
  end if;
  return query
    select p.* from public.products p
     where category_ids is null
        or exists (select 1 from public.product_categories pc
                    where pc.product_id = p.id and pc.category_id = any (category_ids));
end $$;

revoke execute on function public.admin_products(uuid[]) from public, anon;
grant execute on function public.admin_products(uuid[]) to authenticated;
