-- Relaciones visibles solo si el producto es visible para quien consulta (la RLS de products aplica en la subconsulta)
drop policy "lectura publica" on public.product_categories;
create policy "lectura publica" on public.product_categories for select
  using (exists (select 1 from public.products p where p.id = product_id));
drop policy "lectura publica" on public.product_tags;
create policy "lectura publica" on public.product_tags for select
  using (exists (select 1 from public.products p where p.id = product_id));

-- Búsqueda del catálogo: sin tildes ni mayúsculas, en nombre, SKU, descripción y etiquetas.
-- Filtro opcional por categoría (incluye sus subcategorías).
-- Orden, paginación y conteo se piden por PostgREST: ?order=price.asc&limit=24&offset=0 + Prefer: count=exact
create or replace function public.search_products(q text default null, category_slug text default null)
returns setof public.products
language sql stable security invoker set search_path = ''
as $$
  with term as (
    select nullif(
      replace(replace(replace(public.f_unaccent(lower(trim(coalesce(q, '')))), '\', '\\'), '%', '\%'), '_', '\_'),
      '') as t
  ),
  cat as (
    select c.id from public.categories c where c.slug = category_slug
    union
    select ch.id from public.categories ch join public.categories c on ch.parent_id = c.id where c.slug = category_slug
  )
  select p.*
  from public.products p, term
  where (term.t is null
         or public.f_unaccent(lower(p.name)) like '%' || term.t || '%'
         or lower(p.sku) like '%' || term.t || '%'
         or public.f_unaccent(lower(p.description)) like '%' || term.t || '%'
         or exists (select 1 from public.product_tags pt join public.tags tg on tg.id = pt.tag_id
                    where pt.product_id = p.id
                      and public.f_unaccent(lower(tg.name::text)) like '%' || term.t || '%'))
    and (category_slug is null
         or exists (select 1 from public.product_categories pc
                    where pc.product_id = p.id and pc.category_id in (select id from cat)));
$$;

revoke execute on function public.search_products(text, text) from public;
grant execute on function public.search_products(text, text) to anon, authenticated;
