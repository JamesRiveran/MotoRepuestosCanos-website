-- Reversa de 20261219000100_iva_por_producto.sql (IVA por producto, v2.15). Si ya se aplicó la
-- migración 2, revertirla primero (20261219000200_iva_por_producto_limpieza.sql).
--
-- price vuelve a ser una columna normal con el precio final **del momento de la reversa**: el cliente
-- no ve ningún cambio de precio. Se pierden el precio sin IVA y las tarifas marcadas a mano (los
-- exentos vuelven a decir «IVA incluido» con el mismo precio). El respaldo
-- private.precios_respaldo_v2_15 no se toca (se borra solo con aprobación).
-- Diferencia con el estado anterior: price queda como última columna de products; admin_products se
-- reescribe con ese orden.

lock table public.products in access exclusive mode;

-- 1) Puentes y funciones nuevas fuera.
drop function if exists public.admin_save_product(uuid, text, text, text, numeric, numeric,
  numeric, boolean, text, text[], text, uuid[], text[]);
drop function if exists public.admin_save_product(uuid, text, text, text, numeric, numeric,
  boolean, text, text[], text, uuid[], text[]);

-- 2) price normal con el precio final de hoy, sin marcar los productos como modificados.
alter table public.products add column price_reversa numeric(12, 2);
alter table public.products disable trigger trg_products_updated;
update public.products set price_reversa = price;
alter table public.products enable trigger trg_products_updated;

alter table public.products drop column price;
alter table public.products drop column base_price;
alter table public.products drop column tax_rate;
alter table public.products rename column price_reversa to price;
alter table public.products
  alter column price set not null,
  add constraint products_price_check check (price > 0);
create index idx_products_price on public.products (price);
comment on column public.products.price is 'Colones, IVA incluido';

grant select (price) on public.products to anon, authenticated;

-- 3) search_products sin tax_rate (como en 20261205030636_quitar_tax_rate.sql).
drop function public.search_products(text, text, text[], text[], text[]);

create function public.search_products(
  q text default null, category_slug text default null,
  filter_sizes text[] default null, filter_colors text[] default null,
  filter_tags text[] default null)
returns table (id uuid, sku text, name text, description text, price numeric,
               image_path text, size text, colors text[],
               created_at timestamptz, updated_at timestamptz)
language sql stable set search_path = '' as $$
  with recursive term as (
    select nullif(
      replace(replace(replace(public.f_unaccent(lower(trim(coalesce(q, '')))), '\', '\\'), '%', '\%'), '_', '\_'),
      '') as t
  ),
  cat as (
    select c.id from public.categories c where c.slug = category_slug
    union
    select ch.id from public.categories ch join cat on ch.parent_id = cat.id
  )
  select p.id, p.sku, p.name, p.description, p.price, p.image_path, p.size, p.colors,
         p.created_at, p.updated_at
  from public.products p, term
  where p.is_active
    and (term.t is null
         or public.f_unaccent(lower(p.name)) like '%' || term.t || '%'
         or lower(p.sku) like '%' || term.t || '%'
         or public.f_unaccent(lower(coalesce(p.description, ''))) like '%' || term.t || '%'
         or exists (select 1 from public.product_tags pt join public.tags tg on tg.id = pt.tag_id
                    where pt.product_id = p.id
                      and public.f_unaccent(lower(tg.name::text)) like '%' || term.t || '%'))
    and (category_slug is null
         or exists (select 1 from public.product_categories pc
                    where pc.product_id = p.id and pc.category_id in (select id from cat)))
    and (filter_sizes is null or cardinality(filter_sizes) = 0 or p.size = any (filter_sizes))
    and (filter_colors is null or cardinality(filter_colors) = 0 or p.colors && filter_colors)
    and (filter_tags is null or cardinality(filter_tags) = 0
         or exists (select 1 from public.product_tags pt join public.tags tg on tg.id = pt.tag_id
                    where pt.product_id = p.id
                      and lower(tg.name::text) in (select lower(x) from unnest(filter_tags) x)));
$$;

revoke execute on function public.search_products(text, text, text[], text[], text[]) from public;
grant execute on function public.search_products(text, text, text[], text[], text[]) to anon, authenticated;

-- 4) admin_products con el orden de columnas actual (price al final).
create or replace function public.admin_products(category_ids uuid[] default null)
returns setof public.products
language plpgsql stable security definer set search_path = '' as $$
declare
  v_stock boolean;
begin
  if not (select public.has_permission('productos.ver')) then
    raise exception 'No tienes permiso para ver los productos del panel.' using errcode = '42501';
  end if;
  v_stock := (select public.has_permission('existencias.ver'));
  return query
    select p.id, p.sku, p.name, p.description,
           case when v_stock then p.stock end::numeric(12, 3),
           p.image_path, p.is_active, p.created_at, p.updated_at, p.size, p.colors,
           case when v_stock then p.stock_status end::text,
           p.price
      from public.products p
     where category_ids is null
        or exists (select 1 from public.product_categories pc
                    where pc.product_id = p.id and pc.category_id = any (category_ids));
end $$;

-- 5) Disparador de columnas con price (como en la migración 21).
create or replace function private.guard_product_changes()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'authenticated' or (select public.is_admin()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not public.has_permission('productos.editar') then
      raise exception 'No tienes permiso para crear productos.' using errcode = '42501';
    end if;
    if new.is_active and not public.has_permission('productos.publicar') then
      raise exception 'No tienes permiso para publicar productos.' using errcode = '42501';
    end if;
    if new.image_path is not null and not public.has_permission('fotos.editar') then
      raise exception 'No tienes permiso para cambiar fotos.' using errcode = '42501';
    end if;
    if new.stock <> 0 and not public.has_permission('existencias.ver') then
      raise exception 'No tienes permiso para cambiar existencias.' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.is_active is distinct from old.is_active
     and not public.has_permission('productos.publicar') then
    raise exception 'No tienes permiso para publicar ni ocultar productos.' using errcode = '42501';
  end if;
  if new.image_path is distinct from old.image_path and not public.has_permission('fotos.editar') then
    raise exception 'No tienes permiso para cambiar fotos.' using errcode = '42501';
  end if;
  if new.stock is distinct from old.stock and not public.has_permission('existencias.ver') then
    raise exception 'No tienes permiso para cambiar existencias.' using errcode = '42501';
  end if;
  if (new.id, new.sku, new.name, new.description, new.price, new.size, new.colors, new.created_at)
       is distinct from
     (old.id, old.sku, old.name, old.description, old.price, old.size, old.colors, old.created_at)
     and not public.has_permission('productos.editar') then
    raise exception 'No tienes permiso para editar productos.' using errcode = '42501';
  end if;
  return new;
end $$;

-- 6) admin_save_product con precio final (como en la migración 21).
create function public.admin_save_product(
  p_id uuid, p_sku text, p_name text, p_description text, p_price numeric, p_stock numeric,
  p_is_active boolean, p_size text, p_colors text[], p_image_path text, p_category_ids uuid[],
  p_tag_names text[])
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_tags text[];
  v_edit boolean := public.has_permission('productos.editar');
  v_photo boolean := public.has_permission('fotos.editar');
  v_publish boolean := public.has_permission('productos.publicar');
  v_stock boolean := public.has_permission('existencias.ver');
begin
  if not (v_edit or v_photo or v_publish) then
    raise exception 'No tienes permiso para guardar productos.' using errcode = '42501';
  end if;
  if v_edit and coalesce(cardinality(p_category_ids), 0) = 0 then
    raise exception 'El producto necesita al menos una categoría.' using errcode = '23514';
  end if;

  update public.products p
     set sku = case when v_edit then trim(p_sku) else p.sku end,
         name = case when v_edit then trim(p_name) else p.name end,
         description = case when v_edit then nullif(trim(p_description), '') else p.description end,
         price = case when v_edit then p_price else p.price end,
         is_active = case when v_publish then p_is_active else p.is_active end,
         size = case when v_edit then nullif(trim(p_size), '') else p.size end,
         colors = case when v_edit then coalesce(p_colors, '{}') else p.colors end,
         image_path = case when v_photo then nullif(trim(p_image_path), '') else p.image_path end
   where p.id = p_id;
  if found then
    if v_stock then
      update public.products set stock = p_stock where id = p_id;
    end if;
  else
    if not v_edit then
      raise exception 'No tienes permiso para crear productos.' using errcode = '42501';
    end if;
    insert into public.products (id, sku, name, description, price, stock, is_active, size, colors,
                                 image_path)
    values (p_id, trim(p_sku), trim(p_name), nullif(trim(p_description), ''), p_price,
            case when v_stock then p_stock else 0 end,
            v_publish and p_is_active, nullif(trim(p_size), ''), coalesce(p_colors, '{}'),
            case when v_photo then nullif(trim(p_image_path), '') end);
  end if;

  if not v_edit then
    return p_id;
  end if;

  delete from public.product_categories pc where pc.product_id = p_id;
  insert into public.product_categories (product_id, category_id)
  select p_id, c from (select distinct unnest(p_category_ids) as c) x;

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

revoke execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric,
  boolean, text, text[], text, uuid[], text[]) from public, anon;
grant execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric,
  boolean, text, text[], text, uuid[], text[]) to authenticated;
