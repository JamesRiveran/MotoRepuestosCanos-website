-- search_products deja de leer la columna stock (el público no tiene permiso sobre ella) y usa stock_status.
create or replace function public.search_products(
  q text default null, category_slug text default null,
  sizes text[] default null, colors text[] default null)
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
  where p.is_active and p.stock_status <> 'agotado'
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
    and (sizes is null or cardinality(sizes) = 0 or p.size = any (sizes))
    and (colors is null or cardinality(colors) = 0 or p.colors && colors);
$$;
