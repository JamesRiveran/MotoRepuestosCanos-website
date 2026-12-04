-- Fase 2 (catálogo): filtro por marca o modelo (RF-47) y sugerencias frecuentes en la lupa (RF-46).
-- search_products recibe filter_tags (nombres de etiqueta; basta con que el producto tenga una).
-- catalog_facets devuelve además las etiquetas más usadas dentro de la categoría.
-- Las reglas de visibilidad no cambian: solo productos con is_active (requerimientos v2.0).

drop function if exists public.catalog_facets(text);
drop function if exists public.search_products(text, text, text[], text[]);

create function public.search_products(
  q text default null, category_slug text default null,
  filter_sizes text[] default null, filter_colors text[] default null,
  filter_tags text[] default null)
returns table (id uuid, sku text, name text, description text, price numeric, tax_rate numeric,
               image_path text, size text, colors text[], stock_status text,
               created_at timestamptz, updated_at timestamptz)
language sql stable security invoker set search_path = ''
as $$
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
         p.stock_status, p.created_at, p.updated_at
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

-- Valores para los filtros dentro de una categoría: tallas, colores y las 30 etiquetas más usadas
create function public.catalog_facets(category_slug text default null)
returns table (sizes text[], colors text[], tags text[])
language sql stable security invoker set search_path = ''
as $$
  with p as (select s.id, s.size, s.colors from public.search_products(null, category_slug) s),
  top_tags as (
    select tg.name::text as name, count(*) as total
    from p join public.product_tags pt on pt.product_id = p.id join public.tags tg on tg.id = pt.tag_id
    group by tg.name order by total desc, tg.name limit 30
  )
  select coalesce((select array_agg(distinct p.size order by p.size) from p where p.size is not null), '{}'::text[]),
         coalesce((select array_agg(distinct c order by c) from p, unnest(p.colors) c), '{}'::text[]),
         coalesce((select array_agg(t.name order by t.total desc, t.name) from top_tags t), '{}'::text[]);
$$;
revoke execute on function public.catalog_facets(text) from public;
grant execute on function public.catalog_facets(text) to anon, authenticated;
