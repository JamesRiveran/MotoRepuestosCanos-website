-- 01_esquema.sql — Motorepuestos Canos MVP (Supabase / PostgreSQL)
-- En Supabase las extensiones viven en el esquema «extensions»
create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists citext with schema extensions;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  parent_id uuid references public.categories(id) on delete restrict,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null check (length(trim(name)) > 0),
  description text not null check (length(trim(description)) > 0),
  price numeric(12,2) not null check (price > 0),          -- colones, IVA incluido
  stock integer not null default 0 check (stock >= 0),
  image_path text,                                         -- null hasta subir la foto desde el mantenimiento
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.products.price is 'Colones, IVA incluido';
comment on column public.products.image_path is 'Ruta en el bucket product-images; null hasta subir la foto desde el mantenimiento';

create table public.product_categories (
  product_id uuid not null references public.products(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  primary key (product_id, category_id)
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name extensions.citext not null unique
);

create table public.product_tags (
  product_id uuid not null references public.products(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (product_id, tag_id)
);

-- updated_at automático
create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger trg_products_updated before update on public.products
  for each row execute function public.set_updated_at();
create trigger trg_categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

-- búsqueda sin tildes
create or replace function public.f_unaccent(text) returns text
  language sql immutable parallel safe set search_path = '' as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;
create index idx_products_name_trgm on public.products using gin (public.f_unaccent(lower(name)) extensions.gin_trgm_ops);
create index idx_products_desc_trgm on public.products using gin (public.f_unaccent(lower(description)) extensions.gin_trgm_ops);
create index idx_products_sku_trgm on public.products using gin (lower(sku) extensions.gin_trgm_ops);
create index idx_products_price on public.products (price);
create index idx_products_created on public.products (created_at desc);
create index idx_product_categories_cat on public.product_categories (category_id);
create index idx_product_tags_tag on public.product_tags (tag_id);
create index idx_categories_parent on public.categories (parent_id);

-- RLS: lectura pública, escritura solo rol admin (app_metadata.role = 'admin')
create or replace function public.is_admin() returns boolean language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin' $$;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_categories enable row level security;
alter table public.tags enable row level security;
alter table public.product_tags enable row level security;

create policy "lectura publica" on public.categories for select using (true);
create policy "lectura publica activos" on public.products for select using ((is_active and stock > 0) or (select public.is_admin()));  -- stock 0 no se publica
create policy "lectura publica" on public.product_categories for select using (true);
create policy "lectura publica" on public.tags for select using (true);
create policy "lectura publica" on public.product_tags for select using (true);

-- escritura solo admin (políticas separadas por operación para no duplicar la de lectura)
create policy "admin inserta" on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.products for delete to authenticated using ((select public.is_admin()));
create policy "admin inserta" on public.product_categories for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.product_categories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.product_categories for delete to authenticated using ((select public.is_admin()));
create policy "admin inserta" on public.tags for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.tags for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.tags for delete to authenticated using ((select public.is_admin()));
create policy "admin inserta" on public.product_tags for insert to authenticated with check ((select public.is_admin()));
create policy "admin actualiza" on public.product_tags for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin borra" on public.product_tags for delete to authenticated using ((select public.is_admin()));
-- categories: sin política de escritura en el MVP (se cargan por seed; mantenimiento en fase 2)

-- Permisos explícitos para la Data API (el proyecto NO otorga acceso automático a tablas nuevas).
-- Los permisos abren la puerta; las políticas RLS de arriba deciden qué filas y quién escribe.
grant usage on schema public, extensions to anon, authenticated;
grant select on public.categories, public.products, public.product_categories, public.tags, public.product_tags
  to anon, authenticated;
grant insert, update, delete on public.products, public.product_categories, public.tags, public.product_tags
  to authenticated;
grant execute on function public.f_unaccent(text), public.is_admin() to anon, authenticated;
