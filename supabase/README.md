# Supabase — Motorepuestos Canos MVP

Proyecto: `uqcqafnyiguwrgykbqxx` · región us-east-1 · PostgreSQL 17
URL: https://uqcqafnyiguwrgykbqxx.supabase.co

## Estado (5 de diciembre de 2026; Auth actualizado el 15 de diciembre)

| Elemento                                                                              | Estado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tablas `categories`, `products`, `product_categories`, `tags`, `product_tags`         | Creadas con RLS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Árbol de categorías                                                                   | Secciones Motor, Eléctrico y Chasis + Cascos (Cross, Pisteros, Modulares, Abiertos, Niños, Visores) + grupos complementarios (Equipo del motociclista, Accesorios, Herramientas, Otros repuestos); hasta 3 niveles                                                                                                                                                                                                                                                                                                                                            |
| Productos                                                                             | 14.657: los 20 de muestra (visibles) y 14.637 del inventario `Inventario_20261204_1250.xlsx`, cargados el 5 de diciembre de 2026 por `scripts/import-inventory` (todos **ocultos**, con categoría; talla y colores solo en cascos; sin descripción, foto ni etiquetas). A los 20 de muestra la carga solo les actualizó precio y stock. Quedan fuera 18 filas (9 SKU repetidos en el Excel) hasta que el cliente entregue los códigos corregidos                                                                                                              |
| Etiquetas                                                                             | 56 etiquetas, 67 asignaciones (5-dic; ninguna sin uso). La carga del inventario no crea etiquetas                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Bucket `product-images`                                                               | **Respaldo desde el 18-dic:** las fotos están en Cloudflare R2 (misma ruta; ver abajo) y el panel ya no escribe aquí. **Privado desde el 20-dic** (migración 25; antes público), 2 MB, JPEG/PNG/WebP; lectura, escritura, borrado y listado solo admin. Su borrado se decide el 28-dic.                                                                                                                                                                                                                                                                       |
| Función `search_products(q, category_slug, filter_sizes, filter_colors, filter_tags)` | Sin tildes; nombre, SKU, descripción y etiquetas; incluye subcategorías a cualquier profundidad; filtro por marca o modelo (`filter_tags`, basta una coincidencia, sin distinguir mayúsculas); no devuelve `stock` ni `stock_status` (v2.4)                                                                                                                                                                                                                                                                                                                   |
| Función `catalog_facets(category_slug, tag_limit)`                                    | Tallas, colores y las etiquetas de la categoría de la más usada a la menos: 30 por omisión, todas con `tag_limit` null (v2.16; el catálogo pide todas para el campo de «Marca o modelo»; filtros del catálogo y sugerencias de la lupa)                                                                                                                                                                                                                                                                                                                       |
| Vista `admin_duplicate_skus`                                                          | Alerta de SKU duplicados (no corrige nada). Sin filas para quien no es administrador; el visitante no tiene permiso                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Función `admin_products(category_ids)`                                                | Productos con stock para el panel; solo administradores (si no, error 42501). `category_ids` (opcional) filtra por categorías: el panel manda la elegida y sus subcategorías. PostgREST filtra columnas, ordena, pagina, cuenta e incluye relaciones sobre el resultado, pero **no filtra por relaciones embebidas** (para eso está el parámetro)                                                                                                                                                                                                             |
| Función `admin_save_product(...)`                                                     | Guarda un producto (crear o editar, el id lo genera el panel) con categorías y etiquetas en una transacción; `security invoker` (RLS decide), error 42501 si no es administrador y 23514 si no tiene categorías                                                                                                                                                                                                                                                                                                                                               |
| Columnas nuevas en `products`                                                         | `stock numeric(12,3)` (decimal y negativo), `size` y `colors[]` (solo cascos, v2.1), `stock_status` (disponible / posible_agotado / agotado)                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Asesor de seguridad                                                                   | Avisos esperados (18-dic): lint 0029 (`security definer` que ejecuta `authenticated`) en `admin_products()`, `admin_list_staff()`, `admin_set_staff_modules()` y `has_permission()`, y lint 0028 (la ejecuta `anon`) en `has_permission()`. Todos intencionales: las tres primeras verifican el permiso adentro y fallan con 42501; `has_permission()` solo responde sobre quien llama (al visitante, siempre `false`) y la necesitan las políticas de lectura y el Worker (por RPC); y «Leaked Password Protection Disabled» de Auth (pendiente de decisión) |

## Migraciones (en orden)

1. `20261201060106_esquema_inicial.sql` — tablas, índices, `is_admin()`, RLS y permisos de la Data API
2. `20261201060113_storage_product_images.sql` — bucket y políticas de Storage
3. `20261201060234_revocar_rls_auto_enable_api.sql` — saca de la API la función del trigger de RLS automático
4. `20261201060358_busqueda_y_visibilidad_relaciones.sql` — búsqueda y visibilidad de relaciones
5. `20261201060958_admins_autorizados.sql` — lista privada de correos admin y trigger que asigna el rol
6. `20261201061017_admins_autorizados_comparacion_minusculas.sql` — corrección de mayúsculas en el trigger
7. `20261204025812_requerimientos_po_v1_5.sql` — alineación con los requerimientos del PO v1.5 (stock decimal y negativo, SKU repetibles, IVA por artículo, secciones Chasis/Eléctrico/Motor, Cascos, talla y color, `stock` oculto al público, vista `admin_duplicate_skus`)
8. `20261204025828_search_products_sin_columna_stock.sql` — `search_products` usa `stock_status` en lugar de `stock`
9. `20261204025916_search_products_parametros_filtro.sql` — parámetros `filter_sizes` y `filter_colors`; nueva `catalog_facets`
10. `20261204042121_visibilidad_solo_por_administrador.sql` — la publicación depende solo de `is_active`; el stock ya no oculta productos (requerimientos v2.0)
11. `20261204043428_filtro_etiquetas_catalogo.sql` — filtro por marca o modelo en `search_products` (`filter_tags`, RF-47) y etiquetas frecuentes en `catalog_facets` (RF-46)
12. `20261204054917_stock_oculto_al_publico.sql` — el stock no se muestra al cliente (requerimientos v2.4): `anon` ya no lee `stock_status` y `search_products` deja de devolverla; el administrador la sigue leyendo
13. `20261205030636_quitar_tax_rate.sql` — todos los precios incluyen IVA (requerimientos v2.6): se elimina `tax_rate` con su restricción y `search_products` deja de devolverla (mismos parámetros, lógica y permisos; `catalog_facets` sin cambios)
14. `20261205033321_rol_admin_persistente.sql` — el rol de administrador se perdía porque Supabase Auth reescribe `raw_app_meta_data` al iniciar sesión: el disparador también escucha esa columna, y se devolvió el rol a las cuentas confirmadas de la lista
15. `20261205035823_stock_solo_administradores.sql` — el stock y la alerta de SKU duplicados solo los lee un administrador: `authenticated` lee las mismas columnas que el visitante (sin `stock` ni `stock_status`), función `admin_products()` para el panel y `admin_duplicate_skus` sin filas para quien no es administrador
16. `20261205042348_panel_guardar_producto.sql` — el panel guarda productos y administra fotos: política «admin lee imagenes» (SELECT en `storage.objects` del bucket `product-images`, solo administradores; sin ella no se pueden borrar ni reemplazar fotos) y función `admin_save_product(...)` (`security invoker`: guarda el producto, sus categorías y etiquetas en una sola transacción, exige al menos una categoría, crea las etiquetas nuevas sin repetir mayúsculas y guarda el stock como valor absoluto)
17. `20261205044042_admin_products_por_categoria.sql` — `admin_products(category_ids uuid[] default null)`: el filtro por categoría del panel pasa a ser un parámetro, porque PostgREST no filtra por relaciones embebidas sobre el resultado de una función (`column pgrst_call.category_id does not exist`). Sin parámetro devuelve todo; mismos permisos y verificación
18. `20261205180021_carga_inventario_service_role.sql` — permisos para la clave secreta (`service_role`): `select, insert, update, delete` en `products` y `product_categories`, y `select` en `categories`. El proyecto no da acceso automático a tablas nuevas y la carga masiva (y su reversión) los necesita. **Se quedan fijos** (decisión del 5 de diciembre de 2026) para las actualizaciones futuras del inventario; ver «Reglas de acceso»
19. `20261218233333_quitar_privilegios_sobrantes.sql` — aplicada el 18-dic. Quita a `anon` y `authenticated` los privilegios `TRUNCATE`, `TRIGGER`, `REFERENCES` y `MAINTAIN` que daban los privilegios por omisión (no los usa nada) y los saca de los privilegios por omisión de las tablas nuevas
20. `20261218233504_empleados_y_permisos.sql` — aplicada el 18-dic. Empleados del panel (v2.14): `staff_members`, `staff_permissions`, `has_permission()`, `admin_list_staff()`, `admin_set_staff_modules()`, `is_admin_email()` y los disparadores de contraseña temporal y de rol (ver «Empleados y permisos»)
21. `20261218233550_productos_por_permiso.sql` — aplicada el 18-dic. Productos según el módulo: políticas con `has_permission()`, disparador `trg_products_guard`, `admin_products()` con el stock en `null` sin «Ver existencias» y `admin_save_product()` que conserva lo que el empleado no puede cambiar
22. `20261219044757_iva_por_producto.sql` — **aplicada el 18-dic con aprobación** (14.657 precios finales idénticos al respaldo; `updated_at` sin cambios: misma huella antes y después). IVA por producto (requerimientos v2.15): respaldo `private.precios_respaldo_v2_15 (id, price, respaldado_el)` con los precios finales de antes (se conserva hasta que el usuario apruebe borrarlo); `base_price numeric(14,4)` (precio sin IVA, > 0) y `tax_rate numeric(5,2)` (0 a 100, por omisión 13); conversión `base_price = round(price / 1,13; 4)` con el disparador de `updated_at` apagado (los productos no quedan como modificados); `price` pasa a ser **generada** `round(base_price × (1 + tax_rate / 100))` con `check (price > 0)` y su índice; **verificación**: si un solo precio final difiere del respaldo, la migración falla y no se aplica nada. Permisos por columna: `anon` lee `price` y `tax_rate` (nunca `base_price`); `authenticated` además `base_price`. `search_products` devuelve `tax_rate`; `admin_products` se reescribe con el nuevo orden de columnas (`price` quedó al final) y devuelve `base_price`, `tax_rate` y `price`; `trg_products_guard` exige «productos.editar» para `base_price` y `tax_rate`; `admin_save_product(p_id, p_sku, p_name, p_description, p_base_price, p_tax_rate, p_stock, p_is_active, p_size, p_colors, p_image_path, p_category_ids, p_tag_names)`. La firma anterior (`p_price`, precio final) queda como **puente** para el panel publicado mientras se despliega el nuevo: convierte con la tarifa del producto.
23. `20261219052957_iva_por_producto_limpieza.sql` — **aplicada el 18-dic con aprobación**, después de publicar el sitio nuevo. Quita el puente (la firma anterior de `admin_save_product`).
24. `20261221013330_catalog_facets_tag_limit.sql` — requerimientos v2.16: `catalog_facets` recibe `tag_limit` (por omisión 30, como antes; null = todas; negativo = 0). El sitio anterior sigue funcionando con ella, así que **se aplica antes de publicar** el catálogo que pasa `tag_limit`. **Aplicada el 20-dic con aprobación** (la base le asignó esta versión; archivo y reversa renombrados). Comprobado: Motor devuelve 30 por omisión y 53 con `null`; el catálogo completo, 87; una sola firma. Tipos regenerados: solo cambió `catalog_facets` (`tag_limit?: number`). Reversa en `rollback/` (publicar antes un sitio que no pase `tag_limit`). Pruebas sin conexión: `supabase/tests/catalog-facets.test.ts`.

25. `20261221020842_bucket_product_images_privado.sql` — **aplicada el 20-dic con aprobación**: el bucket de respaldo `product-images` de Supabase Storage pasa a **privado** (`public = false`). Motivo: _Cached Egress_ 5,71 / 5 GB del plan gratis en diciembre (casi todo el 15-dic, ver la bitácora) y un rastreador que seguía pidiendo direcciones viejas. Las políticas de `storage.objects` no cambian (el administrador lee, sube y borra con su sesión; la clave secreta no pasa por RLS). Probada sin conexión en `supabase/tests/storage-bucket.test.ts`.
    Reversas de las migraciones 19 a 25: `supabase/rollback/` (mismo nombre). Las 22 y 23 tienen la versión que les asignó la base (archivos y reversas renombrados). En los tipos generados `price` aparece como `number | null` porque es generada (nunca llega nula).

**Reversa del IVA por producto** (con aprobación, en orden): `rollback/20261219052957_iva_por_producto_limpieza.sql` (devuelve el puente) y luego `rollback/20261219044757_iva_por_producto.sql`: `price` vuelve a ser una columna normal con el **precio final del momento** (el cliente no ve cambios), se borran `base_price` y `tax_rate` (se pierden las tarifas marcadas a mano: los exentos vuelven a «IVA incluido» con el mismo precio) y se restauran `search_products`, `admin_products`, el disparador y `admin_save_product(p_price, …)`; el respaldo no se toca. Volver a aplicar la migración 1 después exige quitar antes el respaldo (con aprobación). Verificado sin conexión en `supabase/tests/tax-rate.test.ts`.

`seed.sql` carga categorías y los 20 productos de muestra (ya aplicado en el proyecto).

**Etiquetas (revisión del 20-dic, solo lectura):** 143 en total; 87 están en productos visibles (las agregó el negocio a mano en el panel entre el 15 y el 20-dic; la carga del inventario no crea etiquetas); las del seed están solo en los 20 productos de muestra (ocultos); «pink» y «rosa» no tienen uso. Muchas no son marca ni modelo («terminal», «aceite», «2t»…): la v2.19 agregará un tipo de etiqueta (propuesta de clasificación en `docs/datos/CLASIFICACION_ETIQUETAS_v2.19.md`, por confirmar con el negocio). **«pink» y «rosa» borradas el 20-dic** (con aprobación: `delete … where name in ('pink', 'rosa') and not exists (…product_tags…) returning`, devolvió las 2; quedan 141 etiquetas). **Pendiente:** decidir si se borran los 20 productos de muestra** del seed y sus etiquetas (no se tocan por ahora).

Para vincular el repositorio: `supabase link --project-ref uqcqafnyiguwrgykbqxx`.
Los nombres de los archivos coinciden versión por versión con el historial remoto (`supabase_migrations.schema_migrations`) y su SQL es el que se aplicó; por eso `supabase db push` no encuentra nada pendiente. Toda migración nueva se crea con su propia versión y nunca se editan las aplicadas.

## Reglas de acceso

| Quién                                              | Puede                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitante (sin sesión)                             | Leer categorías, etiquetas y productos con `is_active = true`, sea cual sea su stock, con su precio final (`price`) y su tarifa (`tax_rate`). **No puede leer las columnas `stock`, `stock_status` ni `base_price`** (v2.15) (privilegios por columna; el stock no se muestra al cliente, v2.4)                                                                                                                                                                                                                                                                                  |
| Usuario con sesión sin rol                         | Lo mismo que el visitante: no lee `stock` ni `stock_status`, `admin_products()` le da error de permisos y `admin_duplicate_skus` no le devuelve filas. Con el registro público desactivado, solo existe una cuenta así si se la invita                                                                                                                                                                                                                                                                                                                                           |
| Admin (`app_metadata.role = 'admin'`)              | Ver todos los productos (con stock, **solo por `admin_products()`**: ni el administrador lee `stock` directamente en la tabla); crear, editar y borrar productos, sus categorías y etiquetas; subir imágenes                                                                                                                                                                                                                                                                                                                                                                     |
| Empleado (`app_metadata.role = 'employee'`, v2.14) | Solo lo de sus módulos y solo si está activo y ya cambió la contraseña temporal (`has_permission()`; ver «Empleados y permisos»). Nunca lee `stock` en la tabla; sin «Ver existencias», `admin_products()` se lo da en `null`. No ve ni cambia `staff_*` de otros                                                                                                                                                                                                                                                                                                                |
| Clave secreta (`service_role`)                     | Leer, crear, modificar y borrar `products` y `product_categories`, y leer `categories` (migración 18), sin RLS (`service_role` la ignora por diseño). Existe solo para la carga y las actualizaciones del inventario desde Excel (`scripts/import-inventory`): la clave vive **únicamente** en `.env.local` de la máquina que carga (sin prefijo `VITE_`, nunca en el frontend ni en el repositorio) y se **borra en Supabase al terminar** cada carga. Sin una clave vigente, estos permisos no los puede usar nadie. No tiene permisos sobre `tags`, `product_tags` ni Storage |
| Categorías                                         | Nadie las edita por API en el MVP (fase 2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Carga del inventario (fase 8)

- Script: `npm run import:inventory -- --dry-run | --apply | --rollback <lista>` (ver `scripts/import-inventory/README.md`).
- Carga del 5 de diciembre de 2026: 14.637 nuevos, 20 existentes (solo precio y stock), 18 excluidos; 30 lotes en 32 s. Lista para revertir: `data/reportes/carga_20261205_120036.json` (local, ignorada por Git). **Desde la v2.15 esa lista ya no sirve para revertir esa carga**: guarda precios finales y la base guarda el precio sin IVA (el script la rechaza).
- Desde la v2.15: los nuevos entran con `base_price` = «Precio Venta 1» y `tax_rate` 13; las actualizaciones cambian `base_price` y `stock`, nunca `tax_rate` ni la visibilidad.
- Rendimiento con 14.657 productos (en la base, como administrador): `admin_products()` conteo 16 ms; página 1 con categorías y etiquetas 22 ms; última página por nombre 50 ms; búsqueda por texto 56–58 ms; filtro Cascos 6 ms; cada contador de la cabecera 16–17 ms. Catálogo público (`search_products`, `catalog_facets`): menos de 6 ms. Muy por debajo del umbral de ~1 s: no hace falta paginar dentro de la función.

## Uso desde el frontend

```ts
// Panel: guardar un producto con sus categorías y etiquetas (todo o nada). Stock absoluto.
await supabase.rpc('admin_save_product', {
  p_id: id,
  p_sku: '10458',
  p_name: 'Bujía NGK CR7HSA',
  p_description: '',
  p_base_price: 2190.2655, // precio sin IVA (v2.15); el precio final lo calcula la base
  p_tax_rate: 13, // 0 = exento
  p_stock: -1.5,
  p_is_active: false,
  p_size: '',
  p_colors: [],
  p_image_path: '',
  p_category_ids: [categoryId],
  p_tag_names: ['NGK'],
}); // '' en description, size e image_path se guarda como null

// Panel: productos con stock (solo administradores). Mismos filtros, orden y paginación de PostgREST
const { data, count } = await supabase
  .rpc('admin_products', { category_ids: [cascosId, ...subcategoriaIds] }, { count: 'exact' }) // {} = todas
  .select(
    'id, sku, name, base_price, tax_rate, price, stock, stock_status, is_active, product_categories(categories(name))',
  )
  .ilike('name', '%bujia%')
  .order('updated_at', { ascending: false })
  .range(0, 24);

// Guardar el stock: siempre valor absoluto (stock = 5); una expresión que lea el stock actual falla
await supabase.from('products').update({ stock: 5 }).eq('id', id).select('id'); // sin pedir stock

// Catálogo con búsqueda, filtro, orden y paginación
const { data, count } = await supabase
  .rpc('search_products', { q: 'bujia', category_slug: 'electrico' }, { count: 'exact' })
  .select('id, sku, name, price, tax_rate, image_path, created_at') // price = precio final
  .order('price', { ascending: true }) // o 'name', o 'created_at' descendente
  .range(0, 23);
// Nota: la columna usada en .order() debe estar incluida en .select().

// Cascos: filtros por talla y color (el tipo es la subcategoría)
const { data: cascos } = await supabase
  .rpc('search_products', {
    category_slug: 'cascos--pisteros',
    filter_sizes: ['M', 'L'],
    filter_colors: ['Negro'],
  })
  .select('id, sku, name, price, size, colors');
const { data: facetas } = await supabase.rpc('catalog_facets', { category_slug: 'cascos' }); // 30 etiquetas
// Todas las etiquetas (v2.16): tag_limit null
const { data: todas } = await supabase.rpc('catalog_facets', {
  category_slug: 'motor',
  tag_limit: null,
});

// Marca o modelo (etiquetas): basta con que el producto tenga una de las indicadas
const { data: vini } = await supabase
  .rpc('search_products', { category_slug: 'motor', filter_tags: ['VINI', 'NGK'] })
  .select('id, sku, name, price');

// Revalidación del carrito antes de abrir WhatsApp: visibilidad, precio final y tarifa (v2.4, v2.15).
// Usar id (el SKU puede repetirse); nada de stock: no se muestra al cliente.
const { data: vigentes } = await supabase
  .from('products')
  .select('id, sku, name, price, tax_rate')
  .eq('is_active', true)
  .in('id', idsDelCarrito);

// Administración: alerta de SKU duplicados
const { data: duplicados } = await supabase.from('admin_duplicate_skus').select('*');

// URL pública de una imagen (Cloudflare R2 desde el 18-dic; la ruta de image_path no cambió)
const url = `https://img.motorepuestoscanos.com/${product.image_path}`; // miniatura: …-400.webp
```

## Fotos de productos (Cloudflare R2, 18-dic)

Supabase queda para datos y Auth. Las fotos viven en el bucket R2 `product-images` con dominio
`img.motorepuestoscanos.com`; `products.image_path` guarda la misma ruta de siempre
(`products/{id}/{uuid}.{ext}`) y cada foto tiene su miniatura `{uuid}-400.{ext}`. Las sube y borra
el Worker del sitio (`/api/fotos`), que verifica el JWT de Supabase con las claves públicas del
proyecto (`/auth/v1/.well-known/jwks.json`, ES256) y `app_metadata.role = 'admin'`; desde la v2.14
también acepta `employee` y pregunta `has_permission()` a la base con su token (subir: «Fotos»;
borrar: «Fotos» o «Eliminar»; si no puede preguntar, 503). La clave publicable va en las `vars` de
`wrangler.jsonc` (es pública). Copia inicial y vuelta atrás: `scripts/migrate-images-r2/`.

**Bucket de respaldo en Supabase, privado desde el 20-dic.** Antes de cerrarlo se comprobó que nada
del sitio lo usa: `getProductImageUrl`, la consulta adelantada de la ficha, `ProductThumb` y el
panel arman la dirección con `VITE_IMAGES_BASE_URL` (R2); `/api/fotos` sube y borra en R2
(binding `PRODUCT_IMAGES`); el JSON-LD y la `og:image` usan `/og-image.png` del sitio; ningún
`image_path` guarda una dirección completa; las 68 fotos y sus miniaturas responden en R2. Solo dos
lugares nombran la dirección vieja: `cart/model/persisted-cart.ts` (la **reescribe** a R2 en un
carrito guardado antes del 18-dic, no la descarga) y `scripts/migrate-images-r2/` (uso único, con
la clave secreta: `--dry-run` y `--apply` leen por la dirección pública, así que con el bucket
privado ya no sirven sin cambiarlos; `--rollback` sube con la clave secreta y sí funciona).
Verificado después: con un parámetro único la dirección pública responde 400 `Bucket not found`;
catálogo, ficha y panel cargan todas sus fotos de `img.motorepuestoscanos.com` sin pedir nada a
Supabase Storage; `e2e/admin-products-photos.spec.ts` contra el dominio (subir, reemplazar y
borrar) pasó; 0 productos `E2E-…`.

**Límite conocido: la caché del CDN de Supabase.** Las copias que el CDN ya tenía (`max-age=31536000`,
`CF-Cache-Status: HIT`) **se siguen entregando** a quien pida la dirección exacta: Smart CDN solo
las invalida cuando el archivo cambia o se borra, y la purga manual es del plan Pro. Cada una cuenta
como _Cached Egress_. El riesgo es bajo (42 WebP, 2,3 MB en total: haría falta bajar todo el
respaldo unas 2.200 veces en un mes para llegar a 5 GB), pero solo **borrar los archivos** lo corta
del todo (decisión del 28-dic).

**Revertir** (solo con aprobación; vuelve a servir las direcciones viejas y a gastar egress):

```sql
update storage.buckets set public = true where id = 'product-images';
```

Es `supabase/rollback/20261221020842_bucket_product_images_privado.sql`; también se puede en el
dashboard: _Storage → product-images → Edit bucket → Public bucket_.

## Empleados y permisos por sección (v2.14, migraciones aplicadas el 18-dic)

Requerimientos v2.14 (sección 21, punto 23). El administrador agrega empleados desde
`/admin/accesos` y les activa **módulos** (enum `public.panel_module`):

| Módulo               | Qué permite                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| `productos.ver`      | Listado y ficha en el panel (incluidos los ocultos). Cualquier otro módulo lo agrega solo (D4)        |
| `existencias.ver`    | Ver el stock y cambiarlo. Sin él, `admin_products()` devuelve `stock` y `stock_status` en `null` (D1) |
| `productos.editar`   | Crear y editar datos, precio, categorías y etiquetas. Lo que crea sin «Publicar» nace oculto (D3)     |
| `fotos.editar`       | Cambiar la foto (`image_path`) y subir y borrar en `/api/fotos`. Sin «Editar», solo la foto (D2)      |
| `productos.publicar` | `is_active` (interruptor y lote)                                                                      |
| `productos.eliminar` | Borrar productos (y la foto del producto borrado en `/api/fotos`)                                     |

**Piezas en la base** (migraciones 19 a 21):

- `staff_members` (ficha: `display_name` 1–80, `active`, `must_change_password`) y `staff_permissions`
  (un módulo por fila). RLS: cada empleado lee lo suyo y el administrador todo; **nadie escribe por
  la API** (solo `service_role` desde la Edge Function y `admin_set_staff_modules`).
- `has_permission(module)`: verdadero para el administrador, o para un empleado **activo**, **sin
  contraseña temporal pendiente** y con el módulo. Reemplaza a `is_admin()` en las políticas de
  `products`, `product_categories`, `product_tags` y `tags`, y en `admin_products()`,
  `admin_save_product()` y `admin_duplicate_skus`.
- `private.guard_product_changes()` (disparador `trg_products_guard`): con sesión de empleado,
  rechaza con 42501 cada columna que su módulo no cubre (`is_active` → publicar, `image_path` →
  fotos, `stock` → existencias, el resto → editar). No actúa con el administrador ni con
  `service_role` (carga del inventario).
- `admin_save_product()`: sin «Editar» conserva datos, categorías y etiquetas; sin «Existencias»
  conserva el stock (o 0 al crear); sin «Publicar» conserva la visibilidad (u oculto al crear); sin
  «Fotos» conserva la foto. Necesita al menos uno de editar, fotos o publicar.
- `admin_list_staff()` y `admin_set_staff_modules(user_id, modules[])`: solo administrador (42501).
  `is_admin_email(email)`: solo `service_role` (la función no deja agregar a un administrador como
  empleado).
- Disparadores en `auth.users`: `trg_staff_password_changed` levanta `must_change_password` cuando
  cambia la contraseña, y `trg_keep_employee_role` devuelve `role = 'employee'` si Auth lo borra al
  reescribir `raw_app_meta_data` (como la migración 14 con el administrador).

**Edge Function `panel-accesos`** (`supabase/functions/panel-accesos/`): lo que necesita la clave
secreta (crear cuentas, invitar, bloquear, borrar). Acciones `crear` (`mode`: `invitacion` o
`temporal`), `desactivar` (ficha inactiva y bloqueo en Auth), `reactivar` y `retirar` (borra la
cuenta; los permisos se borran en cascada). Errores con código: `limite_correo` (429: el panel
sugiere la contraseña temporal), `correo_no_enviado`, `correo_existente`, `correo_de_administrador`,
`solo_administrador`, `no_autenticado`, `datos_invalidos`, `no_encontrado`. CORS solo para el
dominio, `motorepuestoscanos.vercel.app` y `localhost:5173`/`4173`. Pruebas:
`handler.test.ts` (Vitest, sin red).

- **Despliegue** (desplegada el 18-dic, versión 1; cada nuevo despliegue con aprobación): `verify_jwt = false`, porque la verificación de la plataforma
  solo entiende las claves heredadas; la función verifica el token con `auth.getClaims()` y exige
  `app_metadata.role = 'admin'`. Usa la clave secreta nueva desde `SUPABASE_SECRET_KEYS` (la
  entrada `default`), que Supabase inyecta sola: **no se configura ningún secreto a mano** ni hay
  claves en el repositorio.
- La contraseña temporal (16 caracteres sin 0/O/l/I/1) se devuelve **una sola vez** y no se guarda.
  El empleado debe cambiarla antes de usar cualquier módulo (`has_permission` es falso mientras
  tanto).
- Las invitaciones cuentan para el límite de correo (30 por hora en Auth; 100 por día en Resend).

**Reversa** (en orden inverso, con aprobación): primero retirar a todos los empleados con la
función; luego `supabase/rollback/20261218233550_productos_por_permiso.sql`,
`…233504_empleados_y_permisos.sql` y `…233333_quitar_privilegios_sobrantes.sql`; borrar las tres
filas de `supabase_migrations.schema_migrations` y la función `panel-accesos`. Cada archivo
restaura exactamente el estado anterior (verificado sin conexión con PGlite: 49 elementos iguales).

**Pruebas de permisos sin conexión:** `supabase/tests/permissions.test.ts` (corre con `npm test`) aplica
`supabase/migrations/` en PGlite (`@electric-sql/pglite`, solo desarrollo) sobre un preludio que imita
Supabase (roles, `auth.users`, `auth.jwt()`, storage; `supabase/tests/support/pglite.ts`) y hace 62 comprobaciones (desde la v2.15, también que un empleado sin «Editar» no cambia `base_price` ni `tax_rate`): visitante, empleado
con cada módulo, D1 a D4, desactivado, contraseña temporal, administrador, `service_role` y el rol
persistente. Una migración nueva que rompa una política o una función la hace fallar.

## Administradores

Correos autorizados (tabla `private.admin_emails`, no expuesta en la API):

- picadof202@gmail.com
- james.rivera.nunez@gmail.com

El trigger `trg_assign_admin_role` agrega `app_metadata.role = 'admin'` cuando uno de esos correos
queda confirmado (al aceptar la invitación) y lo vuelve a aplicar cada vez que Supabase Auth reescribe
`raw_app_meta_data` (lo hace al iniciar sesión; antes de la migración 14 el rol se perdía). Un correo que
no está en la lista nunca recibe el rol. Tras recibir el rol, la sesión abierta lo ve al renovarse el JWT
(o al salir y volver a entrar).

Agregar otro administrador (SQL Editor), luego invitarlo desde el dashboard:

```sql
insert into private.admin_emails (email) values ('nuevo@correo.com');
```

Quitar un administrador:

```sql
delete from private.admin_emails where email = 'correo@x.com';
update auth.users set raw_app_meta_data = raw_app_meta_data - 'role' where email = 'correo@x.com';
```

(El JWT que ya tenga sigue vigente hasta que expire, 1 hora por defecto.)

## Configuración de Supabase Auth (dashboard)

Se hace a mano en el dashboard (no hay migración para esto). Estado al 5 de diciembre de 2026:

- **Registro público desactivado** (Authentication → Sign In / Providers → «Allow new users to sign up» apagado). Hasta el 5 de diciembre estuvo **habilitado** por error (este archivo decía que ya estaba hecho); se detectó en la fase 6 con `GET /auth/v1/settings` (`disable_signup`) y el usuario lo desactivó ese día. Las invitaciones siguen funcionando.
- **Site URL:** `https://motorepuestoscanos.com` (fase 10b, cambiada por el usuario el 15-dic; antes la demo `https://motorepuestoscanos.vercel.app` y al principio `http://localhost:5173`).
- **Redirect URLs:** el dominio con y sin `www` (agregadas por el usuario el 15-dic), además de `http://localhost:5173/**` y la demo de Vercel. _Revisar en el dashboard si se conserva la de la demo._
- **Correo:** **SMTP propio con Resend desde el 18 de diciembre de 2026** (configurado por el usuario): `smtp.resend.com:465`, remitente `no-responder@motorepuestoscanos.com`. La clave de API de Resend vive **solo** en Supabase (_Authentication → Emails → SMTP Settings_): nunca en el repositorio ni en `.env`. Prueba del usuario el 18-dic: el correo de recuperación de contraseña llegó. Detalle y límites en «SMTP propio (Resend)» abajo.
- **Email OTP Expiration:** **86400 s (24 horas) desde el 19-dic**, vigencia de los enlaces de invitación y recuperación. Hasta ese día estaba en **3600 s (1 hora)**, aunque este archivo decía 24 horas (lo detectó el usuario al revisar el dashboard y lo cambió). Las plantillas de correo dicen «vence en 24 horas»: si cambia, se cambian con él (`supabase/templates/README.md`). Supabase advierte «OTP expiry exceeds recommended threshold» con 86400 s (recomienda una hora o menos); **se aceptó a propósito** (decisión del usuario, 19-dic) para dar tiempo a las invitaciones: un empleado puede no abrir el correo el mismo día.
- **Cuentas:** james.rivera.nunez@gmail.com (admin), creada el 5 de diciembre con «Add user» (ya confirmada; se usó porque se agotó el límite de envío de correos de Supabase) y el disparador le asignó el rol al crearla. Falta invitar a picadof202@gmail.com. El flujo completo de invitación por correo con el disparador corregido no se ha vuelto a probar: comprobar el rol al invitar a picadof202.
- Los enlaces de los correos vuelven a la Site URL o a `/admin/definir-clave`; el sitio lleva a esa página en ambos casos (`AuthCallbackRedirect`).

### SMTP propio (Resend)

**Estado (18-dic): hecho por el usuario.** Dominio `motorepuestoscanos.com` verificado en Resend (región `us-east-1`, la que ofreció Resend); registros DKIM, SPF (subdominio `send`) y DMARC `p=none` en Cloudflare, todos «DNS only»; SMTP propio activo en Supabase Auth (`smtp.resend.com:465`, remitente `no-responder@motorepuestoscanos.com`).

**Límites de envío** (consultados el 18-dic):

- **Supabase Auth** (_Authentication → Rate Limits_, «emails sent per hour»): al activar el SMTP propio desde el panel, el límite pasa de 2 a **30 correos por hora** (documentación de Supabase, «Custom SMTP»); se puede cambiar ahí. Si se supera, Auth responde 429 (`over_email_send_rate_limit`). _Confirmar en el panel el valor que quedó._
- **Resend, plan Free:** **100 correos por día** (el día se reinicia a medianoche UTC) y **3.000 por mes**; cada destinatario cuenta como un correo. Si se pasa la cuota, Resend rechaza el envío (no lo encola ni lo reintenta) hasta que se reinicie o se cambie de plan.
- Para un negocio con pocos usuarios del panel (invitaciones y recuperaciones de contraseña) estos límites sobran.

**Pendiente de comprobar:** en Gmail, «Mostrar original» de un correo recibido debe decir SPF, DKIM y DMARC: **PASS**; tras unas semanas sin fallas en los reportes, evaluar subir DMARC a `p=quarantine`.

Guía original (propuesta del 15-dic; **las cuentas y los registros los crea el usuario**). El dominio está en Cloudflare (DNS en Cloudflare). Remitente: `no-responder@motorepuestoscanos.com` (no necesita buzón).

1. **Resend:** crear la cuenta y en _Domains → Add Domain_ escribir `motorepuestoscanos.com`; elegir la región más cercana que ofrezca (por ejemplo São Paulo, `sa-east-1`, si está disponible; si no, la de EE. UU.).
2. **DNS en Cloudflare** (_DNS → Records_). Resend muestra los valores exactos; copiarlos tal cual. Son estos tipos (todos «DNS only», sin nube naranja):
   - **DKIM:** `TXT` con nombre `resend._domainkey` y la clave pública que da Resend (`p=…`).
   - **SPF** (del subdominio de rebotes): `TXT` en `send` con `v=spf1 include:amazonses.com ~all`.
   - **MX** (del subdominio de rebotes): `MX` en `send` hacia el servidor que indica Resend (`feedback-smtp.<región>.amazonses.com`), prioridad 10.
   - Resend ofrece configurar Cloudflare automáticamente (botón de Cloudflare en la pantalla del dominio); sirve igual, pero hay que revisar que los registros queden como arriba.
   - El SPF y el MX van en `send.motorepuestoscanos.com`, no en la raíz: no chocan con otro SPF que tenga el dominio.
3. **DMARC:** `TXT` con nombre `_dmarc` y valor `v=DMARC1; p=none; rua=mailto:<dirección de reportes>`. Como el negocio no publica correo, la dirección de reportes puede ser la que da gratis **Cloudflare → Email → DMARC Management**. Empezar con `p=none`; tras unas semanas sin fallas en los reportes, subir a `p=quarantine`.
4. Esperar la verificación del dominio en Resend (normalmente minutos; Cloudflare propaga rápido).
5. **Clave de API** en Resend (_API Keys_): permiso **Sending access** y solo para el dominio `motorepuestoscanos.com`. Se copia una sola vez: va directo a Supabase (paso 6) y **nunca** al repositorio ni a `.env`.
6. **Supabase** → _Authentication → Emails → SMTP Settings_ → «Enable Custom SMTP»:
   - Sender email: `no-responder@motorepuestoscanos.com` · Sender name: `Motorepuestos Canos`
   - Host: `smtp.resend.com` · Port: `465` (o `587`) · Username: `resend` · Password: la clave del paso 5.
7. **Límites** (_Authentication → Rate Limits_): con SMTP propio, revisar «emails sent per hour» (subirlo a un valor razonable para un negocio con dos administradores, por ejemplo 30).
8. **Prueba:** desde `/admin/recuperar-clave` pedir el enlace para una cuenta de administrador; comprobar que llega (no a spam), que el remitente es `no-responder@` y que el enlace abre `https://motorepuestoscanos.com/admin/definir-clave`. En Gmail, «Mostrar original» debe decir SPF, DKIM y DMARC: **PASS**. Después, invitar a picadof202@gmail.com (tarea 6 de la 10b) y comprobar su rol.

### Plantillas de correo (Authentication → Email Templates)

**Desde el 19-dic las plantillas viven en `supabase/templates/`** (`recovery.html` → Reset password, `invite.html` → Invite user; diseño y textos aprobados por el usuario el 19-dic): HTML para correo con tablas y estilos en línea, logo PNG del dominio (`public/correo/`), botón rojo, enlace en texto, plazo, aviso de seguridad, pie y modo oscuro. Asuntos, variables (`ConfirmationURL`, `Email`, `Data.display_name`) y pasos para pegarlas: `supabase/templates/README.md`. Supabase no admite versión de texto plano. Las demás plantillas no se usan y quedan como están.

**Estado:** _pendiente de pegar en el dashboard_ (después de publicar los logos en el dominio) y de la prueba real: invitar desde Accesos a un empleado «Prueba correo» con el alias `+prueba` del administrador (retirarlo al terminar) y pedir la recuperación de la cuenta de administrador; revisar en Gmail web y app, claro y oscuro, que el logo cargue, que el botón abra `/admin/definir-clave` y que «Mostrar original» diga SPF, DKIM y DMARC: PASS.

Plantillas anteriores (hasta el 19-dic), por si hay que volver: asuntos `Invitación al panel de Motorepuestos Canos` y `Restablece tu contraseña · Motorepuestos Canos`, HTML sin estilos con `{{ .Email }}` y un enlace a `{{ .ConfirmationURL }}` (están en el historial de Git de este archivo).
