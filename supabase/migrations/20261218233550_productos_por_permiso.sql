-- Roles del panel, migración 3 de 3 (requerimientos v2.14, decisiones D1 a D5 del 18-dic).
-- Cambia las políticas y funciones de productos de is_admin() a has_permission(módulo). Para el
-- administrador no cambia nada (has_permission le devuelve true); el visitante tampoco cambia.
-- Reversa: supabase/rollback/20261218200200_productos_por_permiso.sql

-- 1) products: leer ocultos con «productos.ver»; crear con «productos.editar»; borrar con
--    «productos.eliminar»; modificar con cualquiera de editar, fotos o publicar (qué columnas puede
--    tocar cada uno lo revisa el disparador del punto 2).
drop policy "lectura publica activos" on public.products;
drop policy "admin inserta" on public.products;
drop policy "admin actualiza" on public.products;
drop policy "admin borra" on public.products;

create policy "lectura publica activos" on public.products
  for select to public
  using (is_active or (select public.has_permission('productos.ver')));

create policy "panel inserta" on public.products
  for insert to authenticated
  with check ((select public.has_permission('productos.editar')));

create policy "panel actualiza" on public.products
  for update to authenticated
  using ((select public.has_permission('productos.editar'))
         or (select public.has_permission('fotos.editar'))
         or (select public.has_permission('productos.publicar')))
  with check ((select public.has_permission('productos.editar'))
              or (select public.has_permission('fotos.editar'))
              or (select public.has_permission('productos.publicar')));

create policy "panel borra" on public.products
  for delete to authenticated
  using ((select public.has_permission('productos.eliminar')));

-- 2) Qué columnas puede cambiar un empleado (RLS no distingue columnas). Para cualquier escritura
--    con sesión del panel que no sea de administrador:
--    - is_active (publicar, ocultar, crear visible) exige «productos.publicar» (D3);
--    - image_path exige «fotos.editar» (D2);
--    - stock exige «existencias.ver» (D1: sin él, un producto nuevo nace con stock 0);
--    - lo demás (SKU, nombre, descripción, precio, talla, colores) exige «productos.editar».
--    La carga del inventario (service_role) y el administrador no pasan por aquí.
create function private.guard_product_changes()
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

revoke execute on function private.guard_product_changes() from public;

create trigger trg_products_guard
  before insert or update on public.products
  for each row execute function private.guard_product_changes();

-- 3) Categorías y etiquetas de un producto, y etiquetas nuevas: «productos.editar».
drop policy "admin inserta" on public.product_categories;
drop policy "admin actualiza" on public.product_categories;
drop policy "admin borra" on public.product_categories;
create policy "panel inserta" on public.product_categories
  for insert to authenticated with check ((select public.has_permission('productos.editar')));
create policy "panel actualiza" on public.product_categories
  for update to authenticated using ((select public.has_permission('productos.editar')))
  with check ((select public.has_permission('productos.editar')));
create policy "panel borra" on public.product_categories
  for delete to authenticated using ((select public.has_permission('productos.editar')));

drop policy "admin inserta" on public.product_tags;
drop policy "admin actualiza" on public.product_tags;
drop policy "admin borra" on public.product_tags;
create policy "panel inserta" on public.product_tags
  for insert to authenticated with check ((select public.has_permission('productos.editar')));
create policy "panel actualiza" on public.product_tags
  for update to authenticated using ((select public.has_permission('productos.editar')))
  with check ((select public.has_permission('productos.editar')));
create policy "panel borra" on public.product_tags
  for delete to authenticated using ((select public.has_permission('productos.editar')));

drop policy "admin inserta" on public.tags;
drop policy "admin actualiza" on public.tags;
drop policy "admin borra" on public.tags;
create policy "panel inserta" on public.tags
  for insert to authenticated with check ((select public.has_permission('productos.editar')));
create policy "panel actualiza" on public.tags
  for update to authenticated using ((select public.has_permission('productos.editar')))
  with check ((select public.has_permission('productos.editar')));
create policy "panel borra" on public.tags
  for delete to authenticated using ((select public.has_permission('productos.editar')));

-- 4) Listado del panel: exige «productos.ver». Sin «existencias.ver», stock y stock_status salen en
--    null: filtrar u ordenar por ellos tampoco revela nada (los filtros se aplican sobre el resultado).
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
    select p.id, p.sku, p.name, p.description, p.price,
           case when v_stock then p.stock end::numeric(12, 3),
           p.image_path, p.is_active, p.created_at, p.updated_at, p.size, p.colors,
           case when v_stock then p.stock_status end::text
      from public.products p
     where category_ids is null
        or exists (select 1 from public.product_categories pc
                    where pc.product_id = p.id and pc.category_id = any (category_ids));
end $$;

-- 5) Guardar desde el formulario: cada parte se guarda solo si quien guarda puede cambiarla; lo
--    demás conserva su valor (D1 a D3). Crear exige «productos.editar». Las categorías y etiquetas
--    se reescriben solo con «productos.editar». Sigue siendo security invoker: RLS y el disparador
--    del punto 2 aplican igual. El stock va en un update aparte porque nadie del panel puede leerlo.
create or replace function public.admin_save_product(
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
    -- Aparte: leer p.stock en el SET exigiría el permiso de columna que nadie del panel tiene.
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

-- 6) Alerta de SKU repetidos: la ve quien puede ver los productos del panel.
create or replace view public.admin_duplicate_skus with (security_invoker = true) as
  select lower(p.sku) as sku, count(*) as total, array_agg(p.id order by p.created_at) as product_ids
  from public.products p
  where (select public.has_permission('productos.ver'))
  group by lower(p.sku)
  having count(*) > 1;
