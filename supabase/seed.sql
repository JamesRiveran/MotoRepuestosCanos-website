-- 02_seed_categorias.sql — árbol inicial (carga única; mantenimiento en fase 2)
-- Generado a partir de Inventario_1.xlsx (14629 artículos)
begin;
insert into public.categories (name, slug, sort_order) values ('Motor', 'motor', 10);
insert into public.categories (name, slug, parent_id, sort_order) select 'Carburación y combustible', 'motor--carburacion-y-combustible', id, 10 from public.categories where slug = 'motor';
insert into public.categories (name, slug, parent_id, sort_order) select 'Cigüeñal y bielas', 'motor--ciguenal-y-bielas', id, 20 from public.categories where slug = 'motor';
insert into public.categories (name, slug, parent_id, sort_order) select 'Cilindros, pistones y anillos', 'motor--cilindros-pistones-y-anillos', id, 30 from public.categories where slug = 'motor';
insert into public.categories (name, slug, parent_id, sort_order) select 'Culata y distribución', 'motor--culata-y-distribucion', id, 40 from public.categories where slug = 'motor';
insert into public.categories (name, slug, parent_id, sort_order) select 'Empaques y retenedores', 'motor--empaques-y-retenedores', id, 50 from public.categories where slug = 'motor';
insert into public.categories (name, slug, parent_id, sort_order) select 'Filtros', 'motor--filtros', id, 60 from public.categories where slug = 'motor';
insert into public.categories (name, slug, parent_id, sort_order) select 'Lubricación y enfriamiento', 'motor--lubricacion-y-enfriamiento', id, 70 from public.categories where slug = 'motor';
insert into public.categories (name, slug, parent_id, sort_order) select 'Sistema de arranque', 'motor--sistema-de-arranque', id, 80 from public.categories where slug = 'motor';
insert into public.categories (name, slug, sort_order) values ('Transmisión', 'transmision', 20);
insert into public.categories (name, slug, parent_id, sort_order) select 'Cadenas', 'transmision--cadenas', id, 10 from public.categories where slug = 'transmision';
insert into public.categories (name, slug, parent_id, sort_order) select 'Caja de cambios', 'transmision--caja-de-cambios', id, 20 from public.categories where slug = 'transmision';
insert into public.categories (name, slug, parent_id, sort_order) select 'Clutch', 'transmision--clutch', id, 30 from public.categories where slug = 'transmision';
insert into public.categories (name, slug, parent_id, sort_order) select 'Piñones y kits de arrastre', 'transmision--pinones-y-kits-de-arrastre', id, 40 from public.categories where slug = 'transmision';
insert into public.categories (name, slug, sort_order) values ('Frenos', 'frenos', 30);
insert into public.categories (name, slug, parent_id, sort_order) select 'Calipers, bombas y mandos', 'frenos--calipers-bombas-y-mandos', id, 10 from public.categories where slug = 'frenos';
insert into public.categories (name, slug, parent_id, sort_order) select 'Discos de freno', 'frenos--discos-de-freno', id, 20 from public.categories where slug = 'frenos';
insert into public.categories (name, slug, parent_id, sort_order) select 'Pastillas y zapatas', 'frenos--pastillas-y-zapatas', id, 30 from public.categories where slug = 'frenos';
insert into public.categories (name, slug, sort_order) values ('Sistema eléctrico', 'sistema-electrico', 40);
insert into public.categories (name, slug, parent_id, sort_order) select 'Baterías', 'sistema-electrico--baterias', id, 10 from public.categories where slug = 'sistema-electrico';
insert into public.categories (name, slug, parent_id, sort_order) select 'Cableado y fusibles', 'sistema-electrico--cableado-y-fusibles', id, 20 from public.categories where slug = 'sistema-electrico';
insert into public.categories (name, slug, parent_id, sort_order) select 'Carga (estator y regulador)', 'sistema-electrico--carga-estator-y-regulador', id, 30 from public.categories where slug = 'sistema-electrico';
insert into public.categories (name, slug, parent_id, sort_order) select 'Encendido', 'sistema-electrico--encendido', id, 40 from public.categories where slug = 'sistema-electrico';
insert into public.categories (name, slug, parent_id, sort_order) select 'Iluminación', 'sistema-electrico--iluminacion', id, 50 from public.categories where slug = 'sistema-electrico';
insert into public.categories (name, slug, parent_id, sort_order) select 'Instrumentos', 'sistema-electrico--instrumentos', id, 60 from public.categories where slug = 'sistema-electrico';
insert into public.categories (name, slug, parent_id, sort_order) select 'Interruptores, llavines y pitos', 'sistema-electrico--interruptores-llavines-y-pitos', id, 70 from public.categories where slug = 'sistema-electrico';
insert into public.categories (name, slug, sort_order) values ('Llantas y ruedas', 'llantas-y-ruedas', 50);
insert into public.categories (name, slug, parent_id, sort_order) select 'Aros y radios', 'llantas-y-ruedas--aros-y-radios', id, 10 from public.categories where slug = 'llantas-y-ruedas';
insert into public.categories (name, slug, parent_id, sort_order) select 'Bocinas y ejes', 'llantas-y-ruedas--bocinas-y-ejes', id, 20 from public.categories where slug = 'llantas-y-ruedas';
insert into public.categories (name, slug, parent_id, sort_order) select 'Llantas', 'llantas-y-ruedas--llantas', id, 30 from public.categories where slug = 'llantas-y-ruedas';
insert into public.categories (name, slug, parent_id, sort_order) select 'Neumáticos (tubos)', 'llantas-y-ruedas--neumaticos-tubos', id, 40 from public.categories where slug = 'llantas-y-ruedas';
insert into public.categories (name, slug, sort_order) values ('Suspensión y dirección', 'suspension-y-direccion', 60);
insert into public.categories (name, slug, parent_id, sort_order) select 'Dirección', 'suspension-y-direccion--direccion', id, 10 from public.categories where slug = 'suspension-y-direccion';
insert into public.categories (name, slug, parent_id, sort_order) select 'Rodamientos', 'suspension-y-direccion--rodamientos', id, 20 from public.categories where slug = 'suspension-y-direccion';
insert into public.categories (name, slug, parent_id, sort_order) select 'Suspensión', 'suspension-y-direccion--suspension', id, 30 from public.categories where slug = 'suspension-y-direccion';
insert into public.categories (name, slug, sort_order) values ('Controles y manubrio', 'controles-y-manubrio', 70);
insert into public.categories (name, slug, parent_id, sort_order) select 'Cables', 'controles-y-manubrio--cables', id, 10 from public.categories where slug = 'controles-y-manubrio';
insert into public.categories (name, slug, parent_id, sort_order) select 'Espejos', 'controles-y-manubrio--espejos', id, 20 from public.categories where slug = 'controles-y-manubrio';
insert into public.categories (name, slug, parent_id, sort_order) select 'Manillas', 'controles-y-manubrio--manillas', id, 30 from public.categories where slug = 'controles-y-manubrio';
insert into public.categories (name, slug, parent_id, sort_order) select 'Manubrios', 'controles-y-manubrio--manubrios', id, 40 from public.categories where slug = 'controles-y-manubrio';
insert into public.categories (name, slug, parent_id, sort_order) select 'Pedales de cambio', 'controles-y-manubrio--pedales-de-cambio', id, 50 from public.categories where slug = 'controles-y-manubrio';
insert into public.categories (name, slug, parent_id, sort_order) select 'Puños y acelerador', 'controles-y-manubrio--punos-y-acelerador', id, 60 from public.categories where slug = 'controles-y-manubrio';
insert into public.categories (name, slug, sort_order) values ('Carrocería y plásticos', 'carroceria-y-plasticos', 80);
insert into public.categories (name, slug, parent_id, sort_order) select 'Asientos', 'carroceria-y-plasticos--asientos', id, 10 from public.categories where slug = 'carroceria-y-plasticos';
insert into public.categories (name, slug, parent_id, sort_order) select 'Descansapiés y patillas', 'carroceria-y-plasticos--descansapies-y-patillas', id, 20 from public.categories where slug = 'carroceria-y-plasticos';
insert into public.categories (name, slug, parent_id, sort_order) select 'Fibras, guardabarros y caretas', 'carroceria-y-plasticos--fibras-guardabarros-y-caretas', id, 30 from public.categories where slug = 'carroceria-y-plasticos';
insert into public.categories (name, slug, parent_id, sort_order) select 'Parrillas y maleteros', 'carroceria-y-plasticos--parrillas-y-maleteros', id, 40 from public.categories where slug = 'carroceria-y-plasticos';
insert into public.categories (name, slug, parent_id, sort_order) select 'Tanques', 'carroceria-y-plasticos--tanques', id, 50 from public.categories where slug = 'carroceria-y-plasticos';
insert into public.categories (name, slug, sort_order) values ('Escape', 'escape', 90);
insert into public.categories (name, slug, sort_order) values ('Lubricantes y químicos', 'lubricantes-y-quimicos', 100);
insert into public.categories (name, slug, sort_order) values ('Equipo del motociclista', 'equipo-del-motociclista', 110);
insert into public.categories (name, slug, parent_id, sort_order) select 'Bolsos y mochilas', 'equipo-del-motociclista--bolsos-y-mochilas', id, 10 from public.categories where slug = 'equipo-del-motociclista';
insert into public.categories (name, slug, parent_id, sort_order) select 'Botas', 'equipo-del-motociclista--botas', id, 20 from public.categories where slug = 'equipo-del-motociclista';
insert into public.categories (name, slug, parent_id, sort_order) select 'Cascos y visores', 'equipo-del-motociclista--cascos-y-visores', id, 30 from public.categories where slug = 'equipo-del-motociclista';
insert into public.categories (name, slug, parent_id, sort_order) select 'Chaquetas y ropa', 'equipo-del-motociclista--chaquetas-y-ropa', id, 40 from public.categories where slug = 'equipo-del-motociclista';
insert into public.categories (name, slug, parent_id, sort_order) select 'Guantes', 'equipo-del-motociclista--guantes', id, 50 from public.categories where slug = 'equipo-del-motociclista';
insert into public.categories (name, slug, parent_id, sort_order) select 'Protecciones y complementos', 'equipo-del-motociclista--protecciones-y-complementos', id, 60 from public.categories where slug = 'equipo-del-motociclista';
insert into public.categories (name, slug, parent_id, sort_order) select 'Ropa para lluvia', 'equipo-del-motociclista--ropa-para-lluvia', id, 70 from public.categories where slug = 'equipo-del-motociclista';
insert into public.categories (name, slug, sort_order) values ('Accesorios', 'accesorios', 120);
insert into public.categories (name, slug, sort_order) values ('Herramientas', 'herramientas', 130);
insert into public.categories (name, slug, sort_order) values ('Tornillería', 'tornilleria', 140);
insert into public.categories (name, slug, sort_order) values ('Otros repuestos', 'otros-repuestos', 150);
commit;

-- Productos de muestra (20). Precio = Precio Venta 1 x 1.13. Imagen en null. SKU 10455 con stock 0 (no se publica).
insert into public.products (sku, name, description, price, stock, image_path) values
  ('10003', 'Llanta 275-18 P126 doble propósito TT Kingstone', 'Llanta 2.75-18 de uso doble propósito (calle y lastre), diseño P126, tipo TT (requiere neumático/tubo). Marca Kingstone.', 12975, 1, null),
  ('11345', 'Aceite Motul 3000 20W50 4T mineral', 'Aceite mineral para motor de 4 tiempos, viscosidad 20W50. Marca Motul, línea 3000.', 5975, 31, null),
  ('10458', 'Bujía NGK CR7HSA', 'Bujía de encendido NGK, referencia CR7HSA.', 2475, 37, null),
  ('10455', 'Bujía NGK BPR6ES', 'Bujía de encendido NGK, referencia BPR6ES.', 2385, 0, null),
  ('21461', 'Batería de gel YTX4L-BS HYT', 'Batería sellada de gel, referencia YTX4L-BS. Marca HYT.', 10975, 11, null),
  ('24236', 'Pastillas de freno FA135 GXT200 / WR200 / XTZ / KDX Darrow', 'Pastillas de freno referencia FA135. Aplicación indicada por el proveedor: GXT200, WR200, XTZ y KDX. Marca Darrow.', 2975, 2, null),
  ('13465', 'Cadena 520H x 120 eslabones YOG', 'Cadena de transmisión paso 520H, 120 eslabones. Marca YOG.', 7550, 15, null),
  ('23538', 'Piñón trasero 40 dientes GN125 / EN / HJ-7 Águila', 'Piñón trasero de 40 dientes. Aplicación indicada por el proveedor: GN125, EN y HJ-7. Marca Águila.', 3975, 2, null),
  ('12788', 'Clutch de arranque completo ZS150 / CGL125 VINI', 'Clutch de arranque completo. Aplicación indicada por el proveedor: ZS150 y CGL125. Marca VINI.', 8275, 2, null),
  ('18846', 'Kit de cilindro XL200 / KBB / CTX / YARA (cadena) VINI', 'Kit de cilindro para motor de distribución por cadena. Aplicación indicada por el proveedor: XL200, KBB, CTX y YARA. Marca VINI.', 20950, 2, null),
  ('20535', 'Filtro de aire XR150L ACT', 'Filtro de aire. Aplicación indicada por el proveedor: XR150L. Marca ACT.', 2375, 12, null),
  ('23991', 'Casco LS2 Flash FF802 blanco / azul eléctrico talla S', 'Casco LS2 modelo Flash FF802, color blanco sólido con azul eléctrico, talla S.', 39850, 2, null),
  ('23128', 'Guantes LS2 Dart 2 negro hombre talla XXL', 'Guantes LS2 modelo Dart 2, color negro, para hombre, talla XXL.', 20650, 3, null),
  ('10777', 'Capa de lluvia Huracán doble forro 3 cierres talla M', 'Capa impermeable de doble forro con 3 cierres, talla M. Marca Huracán.', 39975, 9, null),
  ('11929', 'Direccional NXR / BROS / XL200 / KBB / XLR VINI', 'Direccional. Aplicación indicada por el proveedor: NXR, BROS, XL200, KBB y XLR. Marca VINI.', 1400, 15, null),
  ('10811', 'Cable de acelerador GXT200 / SX250 / INVICTA150 VINI', 'Cable de acelerador (gas). Aplicación indicada por el proveedor: GXT200, SX250 e INVICTA150. Marca VINI.', 1975, 4, null),
  ('10493', 'Rodamiento 6301-2NSL C3 NACHI', 'Rodamiento de bolas referencia 6301-2NSL, juego C3. Marca NACHI.', 2250, 34, null),
  ('15825', 'Mufla completa Katana SMX200 GX', 'Mufla (escape) completa. Aplicación indicada por el proveedor: Katana y SMX200. Marca GX.', 25950, 3, null),
  ('17204', 'Tanque de combustible SMX200 GX', 'Tanque de combustible. Aplicación indicada por el proveedor: SMX200. Marca GX.', 25975, 4, null),
  ('18615', 'Disco de freno delantero XL200 / XLR250 / Tornado / CRF230 Morex', 'Disco de freno delantero. Aplicación indicada por el proveedor: XL200, XLR250, Tornado y CRF230. Marca Morex.', 10550, 2, null);
insert into public.product_categories (product_id, category_id)
select p.id, c.id from (values ('10003','llantas-y-ruedas--llantas'), ('11345','lubricantes-y-quimicos'), ('10458','sistema-electrico--encendido'), ('10455','sistema-electrico--encendido'), ('21461','sistema-electrico--baterias'), ('24236','frenos--pastillas-y-zapatas'), ('13465','transmision--cadenas'), ('23538','transmision--pinones-y-kits-de-arrastre'), ('12788','transmision--clutch'), ('18846','motor--cilindros-pistones-y-anillos'), ('20535','motor--filtros'), ('23991','equipo-del-motociclista--cascos-y-visores'), ('23128','equipo-del-motociclista--guantes'), ('10777','equipo-del-motociclista--ropa-para-lluvia'), ('11929','sistema-electrico--iluminacion'), ('10811','controles-y-manubrio--cables'), ('10493','suspension-y-direccion--rodamientos'), ('15825','escape'), ('17204','carroceria-y-plasticos--tanques'), ('18615','frenos--discos-de-freno')) v(sku,slug)
join public.products p on p.sku=v.sku join public.categories c on c.slug=v.slug;
insert into public.tags (name) select distinct t from (values ('KINGSTONE'), ('275-18'), ('doble propósito'), ('MOTUL'), ('20W50'), ('4T'), ('mineral'), ('NGK'), ('CR7HSA'), ('NGK'), ('BPR6ES'), ('HYT'), ('YTX4L-BS'), ('gel'), ('DARROW'), ('FA135'), ('GXT200'), ('WR200'), ('XTZ'), ('KDX'), ('YOG'), ('520H'), ('AGUILA'), ('GN125'), ('EN'), ('HJ-7'), ('40 dientes'), ('VINI'), ('ZS150'), ('CGL125'), ('VINI'), ('XL200'), ('KBB'), ('CTX'), ('YARA'), ('ACT'), ('XR150L'), ('LS2'), ('FF802'), ('talla S'), ('LS2'), ('talla XXL'), ('HURACAN'), ('talla M'), ('VINI'), ('NXR'), ('BROS'), ('XL200'), ('KBB'), ('XLR'), ('VINI'), ('GXT200'), ('SX250'), ('INVICTA150'), ('NACHI'), ('6301'), ('GX'), ('KATANA'), ('SMX200'), ('GX'), ('SMX200'), ('MOREX'), ('XL200'), ('XLR250'), ('TORNADO'), ('CRF230')) v(t) on conflict (name) do nothing;
insert into public.product_tags (product_id, tag_id)
select p.id, t.id from (values ('10003','KINGSTONE'), ('10003','275-18'), ('10003','doble propósito'), ('11345','MOTUL'), ('11345','20W50'), ('11345','4T'), ('11345','mineral'), ('10458','NGK'), ('10458','CR7HSA'), ('10455','NGK'), ('10455','BPR6ES'), ('21461','HYT'), ('21461','YTX4L-BS'), ('21461','gel'), ('24236','DARROW'), ('24236','FA135'), ('24236','GXT200'), ('24236','WR200'), ('24236','XTZ'), ('24236','KDX'), ('13465','YOG'), ('13465','520H'), ('23538','AGUILA'), ('23538','GN125'), ('23538','EN'), ('23538','HJ-7'), ('23538','40 dientes'), ('12788','VINI'), ('12788','ZS150'), ('12788','CGL125'), ('18846','VINI'), ('18846','XL200'), ('18846','KBB'), ('18846','CTX'), ('18846','YARA'), ('20535','ACT'), ('20535','XR150L'), ('23991','LS2'), ('23991','FF802'), ('23991','talla S'), ('23128','LS2'), ('23128','talla XXL'), ('10777','HURACAN'), ('10777','talla M'), ('11929','VINI'), ('11929','NXR'), ('11929','BROS'), ('11929','XL200'), ('11929','KBB'), ('11929','XLR'), ('10811','VINI'), ('10811','GXT200'), ('10811','SX250'), ('10811','INVICTA150'), ('10493','NACHI'), ('10493','6301'), ('15825','GX'), ('15825','KATANA'), ('15825','SMX200'), ('17204','GX'), ('17204','SMX200'), ('18615','MOREX'), ('18615','XL200'), ('18615','XLR250'), ('18615','TORNADO'), ('18615','CRF230')) v(sku,tag)
join public.products p on p.sku=v.sku join public.tags t on t.name=v.tag::extensions.citext;
select (select count(*) from public.products) productos, (select count(*) from public.product_categories) prod_cat, (select count(*) from public.tags) tags, (select count(*) from public.product_tags) prod_tags;


-- ===== Ajustes de requerimientos PO v1.5 (03-dic-2026) =====
-- En local el seed corre después de las migraciones, así que se repiten aquí los ajustes de datos
-- de la migración 20261204020000 para obtener el mismo estado que el proyecto remoto.
update public.products set description = null;  -- RN-17: las descripciones las registra el administrador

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
