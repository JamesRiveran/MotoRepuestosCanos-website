-- Filtro «Marca o modelo» con campo de búsqueda (requerimientos v2.16, RF-47).
-- catalog_facets recibe tag_limit: cuántas etiquetas devolver, ordenadas de la más usada a la
-- menos usada (empate por nombre). Por omisión 30, como antes: el sitio anterior la sigue llamando
-- solo con category_slug y recibe lo mismo, así que esta migración se aplica antes de publicar.
-- Con tag_limit null devuelve todas las etiquetas de la categoría (el catálogo nuevo las pide todas
-- para que el campo busque entre ellas; muestra las 30 primeras con el campo vacío). Un valor
-- negativo cuenta como 0. Tallas y colores no cambian.
-- Reversa: supabase/rollback/20261221013330_catalog_facets_tag_limit.sql

drop function public.catalog_facets(text);

create function public.catalog_facets(category_slug text default null, tag_limit integer default 30)
returns table (sizes text[], colors text[], tags text[])
language sql stable security invoker set search_path = ''
as $$
  with p as (select s.id, s.size, s.colors from public.search_products(null, category_slug) s),
  top_tags as (
    select tg.name::text as name, count(*) as total
    from p join public.product_tags pt on pt.product_id = p.id join public.tags tg on tg.id = pt.tag_id
    group by tg.name order by total desc, tg.name
    limit case when tag_limit is null then null else greatest(tag_limit, 0) end
  )
  select coalesce((select array_agg(distinct p.size order by p.size) from p where p.size is not null), '{}'::text[]),
         coalesce((select array_agg(distinct c order by c) from p, unnest(p.colors) c), '{}'::text[]),
         coalesce((select array_agg(t.name order by t.total desc, t.name) from top_tags t), '{}'::text[]);
$$;

revoke execute on function public.catalog_facets(text, integer) from public;
grant execute on function public.catalog_facets(text, integer) to anon, authenticated;
