-- IVA por producto (requerimientos v2.15, aprobado el 18 de diciembre de 2026), migración 1 de 2.
-- Reemplaza la decisión de la v2.6 (todos los precios con IVA incluido, sin tarifa por artículo).
--
-- - base_price: precio sin IVA, con 4 decimales (como el Excel). Lo escribe el panel.
-- - tax_rate: tarifa de IVA en %, de 0 a 100 con hasta 2 decimales; 0 = exento. Por omisión 13.
-- - price: sigue siendo el precio final en colones que leen el catálogo, la búsqueda, la ficha, el
--   carrito y la revalidación, pero ahora la calcula la base: round(base_price × (1 + tax_rate/100))
--   a colones enteros (columna generada). Nadie la escribe.
--
-- Conversión de los productos existentes: base_price = round(price / 1,13; 4) y tarifa 13. Antes de
-- terminar se compara cada precio final con el respaldo; si cambia uno solo, la migración falla y no
-- se aplica nada.
--
-- Compatible con el sitio publicado mientras se despliega el nuevo: price conserva nombre y valores,
-- search_products solo agrega una columna y la firma anterior de admin_save_product (p_price, el
-- precio final) queda como puente: convierte a precio sin IVA con la tarifa del producto. La
-- migración 2 (…_iva_por_producto_limpieza) quita ese puente después de publicar.
-- Reversa: supabase/rollback/20261219044757_iva_por_producto.sql

-- Nadie escribe productos mientras se toma el respaldo y se convierte.
lock table public.products in access exclusive mode;

-- 1) Respaldo de los precios finales de hoy. Se conserva hasta que el usuario apruebe borrarlo.
create table private.precios_respaldo_v2_15 (
  id uuid primary key,
  price numeric(12, 2) not null,
  respaldado_el timestamptz not null default now()
);
comment on table private.precios_respaldo_v2_15 is
  'Precios finales antes de la v2.15 (IVA por producto). Borrar solo con aprobación del usuario.';
revoke all on private.precios_respaldo_v2_15 from public;
insert into private.precios_respaldo_v2_15 (id, price) select id, price from public.products;

-- 2) Columnas nuevas y conversión. La conversión no debe marcar los productos como modificados.
alter table public.products
  add column base_price numeric(14, 4),
  add column tax_rate numeric(5, 2) not null default 13
    constraint products_tax_rate_check check (tax_rate between 0 and 100);

alter table public.products disable trigger trg_products_updated;
update public.products set base_price = round(price / 1.13, 4);
alter table public.products enable trigger trg_products_updated;

alter table public.products
  alter column base_price set not null,
  add constraint products_base_price_check check (base_price > 0);

-- 3) price pasa a ser generada. Al borrarla se van su índice, su restricción y sus permisos por
--    columna; se recrean abajo.
alter table public.products drop column price;
alter table public.products
  add column price numeric(12, 2) generated always as (round(base_price * (1 + tax_rate / 100))) stored,
  add constraint products_price_check check (price > 0);
create index idx_products_price on public.products (price);

comment on column public.products.base_price is 'Precio sin IVA en colones (4 decimales). Lo escribe el panel';
comment on column public.products.tax_rate is 'Tarifa de IVA en % (0 a 100, 0 = exento). Por omisión 13';
comment on column public.products.price is
  'Precio final en colones enteros: round(base_price × (1 + tax_rate/100)). Lo calcula la base';

-- 4) Verificación: ningún precio final cambia.
do $$
declare
  v_changed int;
begin
  select count(*) into v_changed
    from public.products p
    full join private.precios_respaldo_v2_15 b on b.id = p.id
   where p.price is distinct from b.price;
  if v_changed > 0 then
    raise exception 'La conversión cambiaría el precio final de % productos; no se aplica nada.', v_changed;
  end if;
end $$;

-- 5) Permisos por columna. El visitante lee el precio final y la tarifa (para «IVA incluido» o
--    «Exento de IVA»), nunca el precio sin IVA. Con sesión también se lee base_price (el formulario).
--    stock y stock_status siguen sin permiso.
grant select (price, tax_rate) on public.products to anon;
grant select (price, tax_rate, base_price) on public.products to authenticated;

-- 6) Búsqueda del catálogo: devuelve también tax_rate. Mismos parámetros, lógica y permisos.
drop function public.search_products(text, text, text[], text[], text[]);

create function public.search_products(
  q text default null, category_slug text default null,
  filter_sizes text[] default null, filter_colors text[] default null,
  filter_tags text[] default null)
returns table (id uuid, sku text, name text, description text, price numeric, tax_rate numeric,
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
  select p.id, p.sku, p.name, p.description, p.price, p.tax_rate, p.image_path, p.size, p.colors,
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

-- 7) Listado del panel: las columnas cambiaron de orden (price quedó al final), así que la función
--    se reescribe con el orden nuevo. Mismos permisos y la misma regla de existencias.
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
           p.base_price, p.tax_rate, p.price
      from public.products p
     where category_ids is null
        or exists (select 1 from public.product_categories pc
                    where pc.product_id = p.id and pc.category_id = any (category_ids));
end $$;

-- 8) Qué columnas puede cambiar un empleado: el precio sin IVA y la tarifa exigen
--    «productos.editar», como antes el precio. price no se revisa: es generada (en un disparador
--    BEFORE todavía no tiene su valor nuevo) y solo cambia si cambian base_price o tax_rate.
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
  if (new.id, new.sku, new.name, new.description, new.base_price, new.tax_rate, new.size,
      new.colors, new.created_at)
       is distinct from
     (old.id, old.sku, old.name, old.description, old.base_price, old.tax_rate, old.size,
      old.colors, old.created_at)
     and not public.has_permission('productos.editar') then
    raise exception 'No tienes permiso para editar productos.' using errcode = '42501';
  end if;
  return new;
end $$;

-- 9) Guardar desde el formulario con precio sin IVA y tarifa (solo con «productos.editar»; sin él
--    se conservan). Lo demás, igual que en la migración 21 (D1 a D3).
create function public.admin_save_product(
  p_id uuid, p_sku text, p_name text, p_description text, p_base_price numeric, p_tax_rate numeric,
  p_stock numeric, p_is_active boolean, p_size text, p_colors text[], p_image_path text,
  p_category_ids uuid[], p_tag_names text[])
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
         base_price = case when v_edit then p_base_price else p.base_price end,
         tax_rate = case when v_edit then p_tax_rate else p.tax_rate end,
         is_active = case when v_publish then p_is_active else p.is_active end,
         size = case when v_edit then nullif(trim(p_size), '') else p.size end,
         colors = case when v_edit then coalesce(p_colors, '{}') else p.colors end,
         image_path = case when v_photo then nullif(trim(p_image_path), '') else p.image_path end
   where p.id = p_id;
  if found then
    -- Aparte: leer p.stock en el SET exigiría el permiso de columna que nadie del panel tiene.
    if v_stock then
      update public.products set stock = p_stock where id = p_id;
    end if;
  else
    if not v_edit then
      raise exception 'No tienes permiso para crear productos.' using errcode = '42501';
    end if;
    insert into public.products (id, sku, name, description, base_price, tax_rate, stock, is_active,
                                 size, colors, image_path)
    values (p_id, trim(p_sku), trim(p_name), nullif(trim(p_description), ''), p_base_price,
            p_tax_rate, case when v_stock then p_stock else 0 end,
            v_publish and p_is_active, nullif(trim(p_size), ''), coalesce(p_colors, '{}'),
            case when v_photo then nullif(trim(p_image_path), '') end);
  end if;

  if not v_edit then
    return p_id;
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

revoke execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric,
  numeric, boolean, text, text[], text, uuid[], text[]) from public, anon;
grant execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric,
  numeric, boolean, text, text[], text, uuid[], text[]) to authenticated;

-- 10) Puente para el panel publicado hasta que se despliegue el nuevo: la firma anterior recibe el
--     precio final y lo convierte a precio sin IVA con la tarifa del producto (13 si es nuevo).
--     Lo quita la migración 2.
create or replace function public.admin_save_product(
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
