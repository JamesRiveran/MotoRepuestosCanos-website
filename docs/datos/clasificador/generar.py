import sys, re, unicodedata, pandas as pd
sys.path.insert(0, '/home/claude/scripts')
from clasificar import clasificar
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.comments import Comment
from openpyxl.utils import get_column_letter

SRC, OUT = sys.argv[1], sys.argv[2]
df = pd.read_excel(SRC, dtype={'Codigo Articulo': str})
df['Nombre'] = df['Nombre'].astype(str).str.strip()
cats = df['Nombre'].map(clasificar)
df['c1'] = cats.str[0]; df['c2'] = cats.str[1]

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

# ---------- Árbol ----------
ORDEN = ['Motor','Transmisión','Frenos','Sistema eléctrico','Llantas y ruedas','Suspensión y dirección',
         'Controles y manubrio','Carrocería y plásticos','Escape','Lubricantes y químicos',
         'Equipo del motociclista','Accesorios','Herramientas','Tornillería','Otros repuestos']
tree = {c: sorted(df[(df.c1 == c) & df.c2.notna()].c2.unique()) for c in ORDEN}
counts = df.groupby(['c1', 'c2'], dropna=False).size()

# ---------- Muestra ----------
MUESTRA = [
 ('10003','Llanta 275-18 P126 doble propósito TT Kingstone','Llanta 2.75-18 de uso doble propósito (calle y lastre), diseño P126, tipo TT (requiere neumático/tubo). Marca Kingstone.',['KINGSTONE','275-18','doble propósito']),
 ('11345','Aceite Motul 3000 20W50 4T mineral','Aceite mineral para motor de 4 tiempos, viscosidad 20W50. Marca Motul, línea 3000.',['MOTUL','20W50','4T','mineral']),
 ('10458','Bujía NGK CR7HSA','Bujía de encendido NGK, referencia CR7HSA.',['NGK','CR7HSA']),
 ('10455','Bujía NGK BPR6ES','Bujía de encendido NGK, referencia BPR6ES.',['NGK','BPR6ES']),
 ('21461','Batería de gel YTX4L-BS HYT','Batería sellada de gel, referencia YTX4L-BS. Marca HYT.',['HYT','YTX4L-BS','gel']),
 ('24236','Pastillas de freno FA135 GXT200 / WR200 / XTZ / KDX Darrow','Pastillas de freno referencia FA135. Aplicación indicada por el proveedor: GXT200, WR200, XTZ y KDX. Marca Darrow.',['DARROW','FA135','GXT200','WR200','XTZ','KDX']),
 ('13465','Cadena 520H x 120 eslabones YOG','Cadena de transmisión paso 520H, 120 eslabones. Marca YOG.',['YOG','520H']),
 ('23538','Piñón trasero 40 dientes GN125 / EN / HJ-7 Águila','Piñón trasero de 40 dientes. Aplicación indicada por el proveedor: GN125, EN y HJ-7. Marca Águila.',['AGUILA','GN125','EN','HJ-7','40 dientes']),
 ('12788','Clutch de arranque completo ZS150 / CGL125 VINI','Clutch de arranque completo. Aplicación indicada por el proveedor: ZS150 y CGL125. Marca VINI.',['VINI','ZS150','CGL125']),
 ('18846','Kit de cilindro XL200 / KBB / CTX / YARA (cadena) VINI','Kit de cilindro para motor de distribución por cadena. Aplicación indicada por el proveedor: XL200, KBB, CTX y YARA. Marca VINI.',['VINI','XL200','KBB','CTX','YARA']),
 ('20535','Filtro de aire XR150L ACT','Filtro de aire. Aplicación indicada por el proveedor: XR150L. Marca ACT.',['ACT','XR150L']),
 ('23991','Casco LS2 Flash FF802 blanco / azul eléctrico talla S','Casco LS2 modelo Flash FF802, color blanco sólido con azul eléctrico, talla S.',['LS2','FF802','talla S']),
 ('23128','Guantes LS2 Dart 2 negro hombre talla XXL','Guantes LS2 modelo Dart 2, color negro, para hombre, talla XXL.',['LS2','talla XXL']),
 ('10777','Capa de lluvia Huracán doble forro 3 cierres talla M','Capa impermeable de doble forro con 3 cierres, talla M. Marca Huracán.',['HURACAN','talla M']),
 ('11929','Direccional NXR / BROS / XL200 / KBB / XLR VINI','Direccional. Aplicación indicada por el proveedor: NXR, BROS, XL200, KBB y XLR. Marca VINI.',['VINI','NXR','BROS','XL200','KBB','XLR']),
 ('10811','Cable de acelerador GXT200 / SX250 / INVICTA150 VINI','Cable de acelerador (gas). Aplicación indicada por el proveedor: GXT200, SX250 e INVICTA150. Marca VINI.',['VINI','GXT200','SX250','INVICTA150']),
 ('10493','Rodamiento 6301-2NSL C3 NACHI','Rodamiento de bolas referencia 6301-2NSL, juego C3. Marca NACHI.',['NACHI','6301']),
 ('15825','Mufla completa Katana SMX200 GX','Mufla (escape) completa. Aplicación indicada por el proveedor: Katana y SMX200. Marca GX.',['GX','KATANA','SMX200']),
 ('17204','Tanque de combustible SMX200 GX','Tanque de combustible. Aplicación indicada por el proveedor: SMX200. Marca GX.',['GX','SMX200']),
 ('18615','Disco de freno delantero XL200 / XLR250 / Tornado / CRF230 Morex','Disco de freno delantero. Aplicación indicada por el proveedor: XL200, XLR250, Tornado y CRF230. Marca Morex.',['MOREX','XL200','XLR250','TORNADO','CRF230']),
]
idx = df.set_index('Codigo Articulo')
rows = []
for sku, nombre, desc, tags in MUESTRA:
    r = idx.loc[sku]
    assert not isinstance(r, pd.DataFrame), sku
    final = round(r['Precio Venta 1'] * 1.13)
    assert abs(r['Precio Venta 1'] * 1.13 - final) < 0.02, sku
    rows.append(dict(sku=sku, nombre_original=r['Nombre'], nombre=nombre, descripcion=desc,
                     precio_sin_iva=float(r['Precio Venta 1']), precio=int(final),
                     stock=int(r['Cantidad Actual']), c1=r['c1'], c2=r['c2'], tags=tags))
M = pd.DataFrame(rows)
assert len(M) == 20 and M.sku.is_unique

# ---------- SQL ----------
q = lambda s: "'" + str(s).replace("'", "''") + "'"
schema = """-- 01_esquema.sql — Motorepuestos Canos MVP (Supabase / PostgreSQL)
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
"""
cat_sql = ["-- 02_seed_categorias.sql — árbol inicial (carga única; mantenimiento en fase 2)",
           f"-- Generado a partir de Inventario_1.xlsx ({len(df)} artículos)", "begin;"]
for i, c in enumerate(ORDEN, 1):
    cat_sql.append(f"insert into public.categories (name, slug, sort_order) values ({q(c)}, {q(slug(c))}, {i*10});")
    for j, s in enumerate(tree[c], 1):
        cat_sql.append(f"insert into public.categories (name, slug, parent_id, sort_order) "
                       f"select {q(s)}, {q(slug(c)+'--'+slug(s))}, id, {j*10} from public.categories where slug = {q(slug(c))};")
cat_sql.append("commit;")

prod_sql = ["-- 03_seed_productos_muestra.sql — 20 productos de muestra",
            "-- Precio = Precio Venta 1 del inventario x 1.13 (IVA 13 %), redondeado. Descripciones en BORRADOR.",
            "-- image_path en null: la foto se carga desde el mantenimiento de productos. El SKU 10455 tiene stock 0 (no debe verse en el catálogo).", "begin;"]
for r in M.itertuples():
    prod_sql.append(f"insert into public.products (sku, name, description, price, stock, image_path) values "
                    f"({q(r.sku)}, {q(r.nombre)}, {q(r.descripcion)}, {r.precio}, {r.stock}, null);")
    cs = slug(r.c1) + ('--' + slug(r.c2) if isinstance(r.c2, str) else '')
    prod_sql.append(f"insert into public.product_categories (product_id, category_id) "
                    f"select p.id, c.id from public.products p, public.categories c where p.sku = {q(r.sku)} and c.slug = {q(cs)};")
    for t in r.tags:
        prod_sql.append(f"insert into public.tags (name) values ({q(t)}) on conflict (name) do nothing;")
        prod_sql.append(f"insert into public.product_tags (product_id, tag_id) select p.id, t.id from public.products p, public.tags t "
                        f"where p.sku = {q(r.sku)} and t.name = {q(t)};")
prod_sql.append("commit;")

open(f'{OUT}/01_esquema.sql', 'w', encoding='utf-8').write(schema)
open(f'{OUT}/02_seed_categorias.sql', 'w', encoding='utf-8').write('\n'.join(cat_sql) + '\n')
open(f'{OUT}/03_seed_productos_muestra.sql', 'w', encoding='utf-8').write('\n'.join(prod_sql) + '\n')

# ---------- Problemas ----------
p = df['Precio Venta 1']; f = p * 1.13
issues = []
dup = df[df['Codigo Articulo'].duplicated(keep=False)]
for r in dup.itertuples(): issues.append(('SKU duplicado', r._1, r.Nombre, 'El código aparece más de una vez; el SKU debe ser único.'))
for r in df[df['Cantidad Actual'] < 0].itertuples(): issues.append(('Stock negativo', r._1, r.Nombre, f'Cantidad {r._3}; la plataforma no admite negativos.'))
for r in df[(df['Cantidad Actual'] % 1 != 0) & (df['Cantidad Actual'] >= 0)].itertuples(): issues.append(('Stock con decimales', r._1, r.Nombre, f'Cantidad {r._3}; definir unidad de venta (p. ej. por centímetro).'))
for r in df[df['Precio Costo'] > p].itertuples(): issues.append(('Precio de venta menor al costo', r._1, r.Nombre, 'Revisar precio (posible error de digitación).'))
tax_ok = (f - f.round()).abs() < 0.02
for r in df[~tax_ok].itertuples(): issues.append(('IVA no identificable', r._1, r.Nombre, f'Precio Venta 1 = {r._5}; al sumar 13 % no da un monto redondo. Confirmar si ya incluye IVA o si lleva otra tarifa.'))
ISS = pd.DataFrame(issues, columns=['Tipo', 'SKU', 'Nombre', 'Detalle'])

# ---------- Excel ----------
wb = Workbook()
H = Font(name='Arial', bold=True, color='FDFDFD'); HF = PatternFill('solid', fgColor='1E0E0F')
N = Font(name='Arial'); BLUE = Font(name='Arial', color='0000FF')
def header(ws, cols, widths):
    for i, (c, w) in enumerate(zip(cols, widths), 1):
        cell = ws.cell(1, i, c); cell.font = H; cell.fill = HF; cell.alignment = Alignment(vertical='center', wrap_text=True)
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = 'A2'

ws = wb.active; ws.title = 'Resumen'
info = [
 ('Fuente', 'Inventario_1.xlsx entregado por el negocio'),
 ('Artículos en el inventario', len(df)),
 ('Con stock mayor a 0', int((df['Cantidad Actual'] > 0).sum())),
 ('Con stock 0 o negativo (NO se publican)', int((df['Cantidad Actual'] <= 0).sum())),
 ('Categorías principales', len(ORDEN)),
 ('Subcategorías', sum(len(v) for v in tree.values())),
 ('Artículos en «Otros repuestos» (clasificar a mano)', int((df.c1 == 'Otros repuestos').sum())),
 ('Problemas de datos detectados', len(ISS)),
 ('Tarifa de IVA', 0.13),
]
ws['A1'] = 'Motorepuestos Canos — Análisis del inventario para el catálogo MVP'; ws['A1'].font = Font(name='Arial', bold=True, size=14)
for i, (k, v) in enumerate(info, 3):
    ws.cell(i, 1, k).font = N; c = ws.cell(i, 2, v); c.font = N
IVA_ROW = 3 + len(info) - 1
ws.cell(IVA_ROW, 2).number_format = '0%'; ws.cell(IVA_ROW, 2).font = BLUE
ws.cell(IVA_ROW, 2).comment = Comment('Supuesto: «Precio Venta 1» del inventario viene SIN IVA; 13 % es la tarifa general de Costa Rica. Al sumar 13 % el 93 % de los precios da un monto redondo, lo que lo confirma para la mayoría.', 'Claude')
ws.cell(IVA_ROW, 3, 'Supuesto editable: el precio final del catálogo = Precio Venta 1 × (1 + IVA)').font = Font(name='Arial', italic=True, color='666666')
notes = ['Notas',
 '• El costo y los demás precios del inventario NO se incluyen en el catálogo (información interna).',
 '• Las descripciones de la muestra son BORRADORES redactados a partir del nombre; el negocio debe validarlas.',
 '• Las aplicaciones (modelos de moto) se toman del nombre del artículo y no garantizan compatibilidad (RN-05).',
 '• Ningún producto trae fotografía: se cargan en null y el administrador sube la foto desde el mantenimiento; mientras tanto el catálogo muestra una imagen genérica.',
 '• Los productos con stock 0 o negativo no se publican; reaparecen automáticamente al reponer existencias.',
 '• La clasificación completa se hizo con reglas por palabra clave; revisar «Otros repuestos» y corregir casos puntuales.']
for i, t in enumerate(notes, IVA_ROW + 2):
    ws.cell(i, 1, t).font = Font(name='Arial', bold=(i == IVA_ROW + 2))
ws.column_dimensions['A'].width = 55; ws.column_dimensions['B'].width = 40
IVA = f"Resumen!$B${IVA_ROW}"

ws = wb.create_sheet('Muestra 20')
cols = ['SKU', 'Nombre en inventario', 'Nombre para catálogo', 'Descripción (borrador)', 'Precio sin IVA (₡)', 'Precio catálogo IVA incl. (₡)',
        'Stock', '¿Se publica?', 'Categoría', 'Subcategoría', 'Etiquetas', 'Imagen']
header(ws, cols, [9, 42, 46, 60, 14, 16, 8, 14, 22, 28, 34, 16])
for i, r in enumerate(M.itertuples(), 2):
    vals = [r.sku, r.nombre_original, r.nombre, r.descripcion, r.precio_sin_iva, f'=ROUND(E{i}*(1+{IVA}),0)', r.stock,
            f'=IF(G{i}>0,"Sí","No (stock 0)")', r.c1, r.c2 if isinstance(r.c2, str) else '', ', '.join(r.tags), 'Pendiente (null)']
    for j, v in enumerate(vals, 1):
        c = ws.cell(i, j, v); c.font = N; c.alignment = Alignment(wrap_text=True, vertical='top')
    ws.cell(i, 5).number_format = '#,##0.00'; ws.cell(i, 6).number_format = '₡#,##0'

ws = wb.create_sheet('Árbol de categorías')
header(ws, ['Categoría', 'Subcategoría', 'Slug', 'Artículos en inventario'], [28, 34, 50, 20])
r = 2
for c in ORDEN:
    tot = int((df.c1 == c).sum())
    for j, v in enumerate([c, '', slug(c), tot], 1):
        ws.cell(r, j, v).font = Font(name='Arial', bold=True)
    r += 1
    for s in tree[c]:
        for j, v in enumerate(['', s, slug(c) + '--' + slug(s), int(counts[(c, s)])], 1):
            ws.cell(r, j, v).font = N
        r += 1
ws.cell(r, 1, 'Total').font = Font(name='Arial', bold=True)
ws.cell(r, 4, f'=SUMIFS(D2:D{r-1},B2:B{r-1},"")').font = Font(name='Arial', bold=True)

ws = wb.create_sheet('Clasificación completa')
header(ws, ['SKU', 'Nombre', 'Categoría', 'Subcategoría', 'Stock', 'Precio sin IVA (₡)', 'Precio catálogo IVA incl. (₡)', '¿Revisar IVA?', '¿Se publica?'],
       [9, 60, 26, 30, 8, 16, 18, 14, 14])
for i, rr in enumerate(df.itertuples(), 2):
    ws.cell(i, 1, rr._1); ws.cell(i, 2, rr.Nombre); ws.cell(i, 3, rr.c1); ws.cell(i, 4, rr.c2 if isinstance(rr.c2, str) else '')
    ws.cell(i, 5, rr._3); ws.cell(i, 6, rr._5).number_format = '#,##0.00'
    ws.cell(i, 7, f'=ROUND(F{i}*(1+{IVA}),0)').number_format = '₡#,##0'
    ws.cell(i, 8, 'No' if tax_ok.iloc[i - 2] else 'Sí')
    ws.cell(i, 9, f'=IF(E{i}>0,"Sí","No")')
ws.auto_filter.ref = f'A1:I{len(df)+1}'

ws = wb.create_sheet('Problemas de datos')
header(ws, ['Tipo', 'SKU', 'Nombre', 'Detalle'], [30, 10, 55, 70])
for i, rr in enumerate(ISS.itertuples(index=False), 2):
    for j, v in enumerate(rr, 1): ws.cell(i, j, v).font = N
ws.auto_filter.ref = f'A1:D{len(ISS)+1}'

wb.save(f'{OUT}/Motorepuestos_Canos_Catalogo_Inicial.xlsx')
print(ISS.Tipo.value_counts().to_string()); print('subcats', sum(len(v) for v in tree.values()))
