-- Alineación con Requerimientos MVP v1.5 del Product Owner (03-dic-2026)
-- RF-30/RN-01 SKU duplicables con alerta · RF-36/RN-08 stock decimal y negativo · RF-32/RN-14 stock negativo visible
-- RN-13 IVA por artículo (exonerados) · RF-39/RF-40 secciones Chasis/Eléctrico/Motor + Cascos · RF-41 talla/color
-- Consolida las migraciones remotas requerimientos_po_v1_5, search_products_sin_columna_stock y search_products_parametros_filtro
-- RF-42/RN-17 descripciones solo del administrador · RF-32 la cantidad exacta no se expone al público

-- 1. Productos ---------------------------------------------------------------
drop policy if exists "lectura publica activos" on public.products;

alter table public.products drop constraint if exists products_sku_key;
create index if not exists idx_products_sku_lower on public.products (lower(sku));

alter table public.products drop constraint if exists products_stock_check;
alter table public.products alter column stock type numeric(12,3) using stock::numeric;
alter table public.products alter column stock set default 0;

alter table public.products alter column description drop not null;
alter table public.products drop constraint if exists products_description_check;
alter table public.products add constraint products_description_check
  check (description is null or length(trim(description)) > 0);

alter table public.products add column if not exists tax_rate numeric(4,2) not null default 13
  check (tax_rate in (0, 1, 2, 4, 13));
alter table public.products add column if not exists size text;
alter table public.products add column if not exists colors text[] not null default '{}';
alter table public.products add column if not exists stock_status text
  generated always as (case when stock < 0 then 'posible_agotado' when stock = 0 then 'agotado' else 'disponible' end) stored;

comment on column public.products.price is 'Colones, precio final con el impuesto que corresponda al artículo';
comment on column public.products.tax_rate is 'Tarifa de IVA aplicada (%). 0 = exonerado. Informativa: price ya es final';
comment on column public.products.stock is 'Existencias referenciales; admite decimales y negativos. No se expone al público';
comment on column public.products.stock_status is 'disponible | posible_agotado | agotado (derivado de stock)';
comment on column public.products.size is 'Talla normalizada (XS, S, M, L, XL, XXL, …) para cascos, guantes, ropa';
comment on column public.products.colors is 'Colores normalizados, p. ej. {Negro,Azul}';
comment on column public.products.description is 'Suministrada solo por el administrador; null si aún no la registra';

create index if not exists idx_products_size on public.products (size);
create index if not exists idx_products_colors on public.products using gin (colors);

-- Publicación: interruptor manual + stock distinto de cero (negativo visible con advertencia)
create policy "lectura publica activos" on public.products for select
  using ((is_active and stock <> 0) or (select public.is_admin()));

-- El público no puede leer la cantidad exacta: privilegios por columna para anon
revoke select on public.products from anon;
grant select (id, sku, name, description, price, tax_rate, image_path, is_active, size, colors,
              stock_status, created_at, updated_at) on public.products to anon;

-- Las descripciones de muestra fueron redactadas durante el montaje, no por el administrador (RN-17)
update public.products set description = null;

-- 2. Categorías: secciones principales ----------------------------------------
-- Motor (sección) absorbe Transmisión, Escape y Lubricantes
update public.categories set parent_id = (select id from public.categories where slug = 'motor')
 where slug in ('transmision', 'escape', 'lubricantes-y-quimicos');
-- Sistema eléctrico pasa a ser la sección Eléctrico
update public.categories set name = 'Eléctrico', slug = 'electrico' where slug = 'sistema-electrico';
-- Chasis (nueva sección)
insert into public.categories (name, slug, sort_order) values ('Chasis', 'chasis', 3)
on conflict (slug) do nothing;
update public.categories set parent_id = (select id from public.categories where slug = 'chasis')
 where slug in ('frenos', 'llantas-y-ruedas', 'suspension-y-direccion', 'controles-y-manubrio',
                'carroceria-y-plasticos', 'tornilleria');
-- Cascos (categoría principal) con subcategorías por tipo
insert into public.categories (name, slug, sort_order) values ('Cascos', 'cascos', 4)
on conflict (slug) do nothing;
insert into public.categories (name, slug, parent_id, sort_order)
select v.name, v.slug, (select id from public.categories where slug = 'cascos'), v.ord
from (values ('Cross', 'cascos--cross', 1), ('Pisteros', 'cascos--pisteros', 2), ('Modulares', 'cascos--modulares', 3),
             ('Abiertos', 'cascos--abiertos', 4), ('Niños y juveniles', 'cascos--ninos', 5)) v(name, slug, ord)
on conflict (slug) do nothing;
update public.categories set name = 'Visores y accesorios para casco', slug = 'cascos--visores-y-accesorios',
       parent_id = (select id from public.categories where slug = 'cascos'), sort_order = 6
 where slug = 'equipo-del-motociclista--cascos-y-visores';
-- Orden de las secciones y grupos complementarios
update public.categories c set sort_order = v.ord
from (values ('motor', 1), ('electrico', 2), ('chasis', 3), ('cascos', 4), ('equipo-del-motociclista', 5),
             ('accesorios', 6), ('herramientas', 7), ('otros-repuestos', 8)) v(slug, ord)
where c.slug = v.slug;

-- 3. Búsqueda del catálogo -----------------------------------------------------
drop function if exists public.search_products(text, text);

create or replace function public.search_products(
  q text default null, category_slug text default null,
  filter_sizes text[] default null, filter_colors text[] default null)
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
  where p.is_active and p.stock_status <> 'agotado'  -- anon no tiene privilegio sobre stock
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
    and (filter_colors is null or cardinality(filter_colors) = 0 or p.colors && filter_colors);
$$;
revoke execute on function public.search_products(text, text, text[], text[]) from public;
grant execute on function public.search_products(text, text, text[], text[]) to anon, authenticated;

-- Valores disponibles para los filtros de talla y color dentro de una categoría
create or replace function public.catalog_facets(category_slug text default null)
returns table (sizes text[], colors text[])
language sql stable security invoker set search_path = ''
as $$
  with p as (select s.size, s.colors from public.search_products(null, category_slug, null, null) s)
  select coalesce((select array_agg(distinct p.size order by p.size) from p where p.size is not null), '{}'::text[]),
         coalesce((select array_agg(distinct c order by c) from p, unnest(p.colors) c), '{}'::text[]);
$$;
revoke execute on function public.catalog_facets(text) from public;
grant execute on function public.catalog_facets(text) to anon, authenticated;

-- 4. Alerta de SKU duplicado para el administrador (no corrige nada) -------------
create or replace view public.admin_duplicate_skus with (security_invoker = true) as
  select lower(sku) as sku, count(*) as total, array_agg(id order by created_at) as product_ids
  from public.products group by lower(sku) having count(*) > 1;
revoke all on public.admin_duplicate_skus from anon, public;
grant select on public.admin_duplicate_skus to authenticated;

-- 5. Datos de muestra: cascos, talla y color --------------------------------------
update public.products set size = 'S', colors = '{Blanco,Azul}' where sku = '23991';
update public.products set size = 'XXL', colors = '{Negro}' where sku = '23128';
update public.products set size = 'M' where sku = '10777';
delete from public.product_categories
 where product_id = (select id from public.products where sku = '23991');
insert into public.product_categories (product_id, category_id)
select p.id, c.id from public.products p, public.categories c
where p.sku = '23991' and c.slug = 'cascos--pisteros'
on conflict do nothing;
