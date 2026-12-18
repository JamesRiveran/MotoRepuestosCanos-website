-- Reversa de 20261218233550_productos_por_permiso.sql: devuelve políticas, funciones y vista
-- exactamente como estaban el 18-dic (copiadas de la base antes del cambio). Aplicar primero (3 → 2 → 1).

drop trigger if exists trg_products_guard on public.products;
drop function if exists private.guard_product_changes();

drop policy "lectura publica activos" on public.products;
drop policy "panel inserta" on public.products;
drop policy "panel actualiza" on public.products;
drop policy "panel borra" on public.products;
create policy "lectura publica activos" on public.products
  for select to public using (is_active or (select public.is_admin()));
create policy "admin inserta" on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.products
  for delete to authenticated using ((select public.is_admin()));

drop policy "panel inserta" on public.product_categories;
drop policy "panel actualiza" on public.product_categories;
drop policy "panel borra" on public.product_categories;
create policy "admin inserta" on public.product_categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.product_categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.product_categories
  for delete to authenticated using ((select public.is_admin()));

drop policy "panel inserta" on public.product_tags;
drop policy "panel actualiza" on public.product_tags;
drop policy "panel borra" on public.product_tags;
create policy "admin inserta" on public.product_tags
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.product_tags
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.product_tags
  for delete to authenticated using ((select public.is_admin()));

drop policy "panel inserta" on public.tags;
drop policy "panel actualiza" on public.tags;
drop policy "panel borra" on public.tags;
create policy "admin inserta" on public.tags
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.tags
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.tags
  for delete to authenticated using ((select public.is_admin()));

create or replace function public.admin_products(category_ids uuid[] default null)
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

create or replace function public.admin_save_product(
  p_id uuid, p_sku text, p_name text, p_description text, p_price numeric, p_stock numeric,
  p_is_active boolean, p_size text, p_colors text[], p_image_path text, p_category_ids uuid[],
  p_tag_names text[])
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_tags text[];
begin
  if not (select public.is_admin()) then
    raise exception 'Solo los administradores pueden guardar productos.' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_category_ids), 0) = 0 then
    raise exception 'El producto necesita al menos una categoría.' using errcode = '23514';
  end if;

  update public.products
     set sku = trim(p_sku), name = trim(p_name), description = nullif(trim(p_description), ''),
         price = p_price, stock = p_stock, is_active = p_is_active, size = nullif(trim(p_size), ''),
         colors = coalesce(p_colors, '{}'), image_path = nullif(trim(p_image_path), '')
   where id = p_id;
  if not found then
    insert into public.products (id, sku, name, description, price, stock, is_active, size, colors,
                                 image_path)
    values (p_id, trim(p_sku), trim(p_name), nullif(trim(p_description), ''), p_price, p_stock,
            p_is_active, nullif(trim(p_size), ''), coalesce(p_colors, '{}'),
            nullif(trim(p_image_path), ''));
  end if;

  delete from public.product_categories pc where pc.product_id = p_id;
  insert into public.product_categories (product_id, category_id)
  select p_id, c from (select distinct unnest(p_category_ids) as c) x;

  -- Sin repetir (sin distinguir mayúsculas); se conserva como se escribió la primera vez.
  select coalesce(array_agg(t order by ord), '{}') into v_tags
    from (select distinct on (lower(trim(x))) trim(x) as t, ord
            from unnest(coalesce(p_tag_names, '{}')) with ordinality as u(x, ord)
           where trim(x) <> ''
           order by lower(trim(x)), ord) y;
  insert into public.tags (name) select t from unnest(v_tags) t on conflict (name) do nothing;
  delete from public.product_tags pt where pt.product_id = p_id;
  insert into public.product_tags (product_id, tag_id)
  select p_id, tg.id from public.tags tg where tg.name = any (v_tags::extensions.citext[]);

  return p_id;
end $$;

create or replace view public.admin_duplicate_skus with (security_invoker = true) as
  select lower(p.sku) as sku, count(*) as total, array_agg(p.id order by p.created_at) as product_ids
  from public.products p
  where (select public.is_admin())
  group by lower(p.sku)
  having count(*) > 1;
