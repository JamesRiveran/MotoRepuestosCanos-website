-- Reversa de 20261221004239_catalog_facets_tag_limit.sql: vuelve a catalog_facets(category_slug)
-- con las 30 etiquetas más usadas. Publicar antes el sitio que no pasa tag_limit (el catálogo de
-- la v2.16 lo pasa y fallaría con esta versión).

drop function public.catalog_facets(text, integer);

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
