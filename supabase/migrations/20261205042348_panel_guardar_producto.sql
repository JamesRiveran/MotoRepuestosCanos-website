-- Fase 7: guardar productos desde el panel y administrar sus fotos.

-- 1) Storage: el administrador ve los objetos del bucket. Sin esta política no puede borrar ni
--    reemplazar fotos: Postgres solo borra o modifica las filas que la política SELECT deja ver.
--    El público sigue viendo las fotos por la URL pública del bucket (no usa esta política).
create policy "admin lee imagenes" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- 2) Guarda un producto con sus categorías y etiquetas en una sola transacción: o se guarda todo o
--    nada. security invoker: corre con los permisos de quien llama, así que RLS sigue decidiendo
--    (solo un administrador escribe). El panel genera el id de los productos nuevos para poder
--    subir la foto antes de guardar. El stock se guarda siempre como valor absoluto.
--    Las etiquetas nuevas se crean (los nombres no distinguen mayúsculas: tags.name es citext).
create function public.admin_save_product(
  p_id uuid, p_sku text, p_name text, p_description text, p_price numeric, p_stock numeric,
  p_is_active boolean, p_size text, p_colors text[], p_image_path text,
  p_category_ids uuid[], p_tag_names text[])
returns uuid
language plpgsql security invoker set search_path = '' as $$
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

revoke execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric, boolean,
  text, text[], text, uuid[], text[]) from public, anon;
grant execute on function public.admin_save_product(uuid, text, text, text, numeric, numeric, boolean,
  text, text[], text, uuid[], text[]) to authenticated;
