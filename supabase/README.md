# Supabase — Motorepuestos Canos MVP

Proyecto: `uqcqafnyiguwrgykbqxx` · región us-east-1 · PostgreSQL 17
URL: https://uqcqafnyiguwrgykbqxx.supabase.co

## Estado (3 de diciembre de 2026)

| Elemento                                                                              | Estado                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tablas `categories`, `products`, `product_categories`, `tags`, `product_tags`         | Creadas con RLS                                                                                                                                                                                                                                                                                                    |
| Árbol de categorías                                                                   | Secciones Motor, Eléctrico y Chasis + Cascos (Cross, Pisteros, Modulares, Abiertos, Niños, Visores) + grupos complementarios (Equipo del motociclista, Accesorios, Herramientas, Otros repuestos); hasta 3 niveles                                                                                                 |
| Productos de muestra                                                                  | 20, todos visibles (el SKU 10455 tiene stock 0 y se muestra igual que los demás: el stock no se muestra al cliente, v2.4). Descripciones vacías: las registra el administrador (RN-17). Talla y colores solo en el casco 23991; guantes (23128) y capa (10777) llevan la talla como etiqueta (requerimientos v2.1) |
| Etiquetas                                                                             | 55 etiquetas, 66 asignaciones                                                                                                                                                                                                                                                                                      |
| Bucket `product-images`                                                               | Público, 2 MB, JPEG/PNG/WebP; escritura solo admin                                                                                                                                                                                                                                                                 |
| Función `search_products(q, category_slug, filter_sizes, filter_colors, filter_tags)` | Sin tildes; nombre, SKU, descripción y etiquetas; incluye subcategorías a cualquier profundidad; filtro por marca o modelo (`filter_tags`, basta una coincidencia, sin distinguir mayúsculas); no devuelve `stock` ni `stock_status` (v2.4)                                                                        |
| Función `catalog_facets(category_slug)`                                               | Tallas, colores y las 30 etiquetas más usadas de la categoría (filtros del catálogo y sugerencias de la lupa)                                                                                                                                                                                                      |
| Vista `admin_duplicate_skus`                                                          | Alerta de SKU duplicados para el administrador (no corrige nada)                                                                                                                                                                                                                                                   |
| Columnas nuevas en `products`                                                         | `stock numeric(12,3)` (decimal y negativo), `size` y `colors[]` (solo cascos, v2.1), `stock_status` (disponible / posible_agotado / agotado)                                                                                                                                                                       |
| Asesor de seguridad                                                                   | Sin hallazgos                                                                                                                                                                                                                                                                                                      |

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

`seed.sql` carga categorías y los 20 productos de muestra (ya aplicado en el proyecto).

Para vincular el repositorio: `supabase link --project-ref uqcqafnyiguwrgykbqxx`.
Los nombres de los archivos coinciden versión por versión con el historial remoto (`supabase_migrations.schema_migrations`) y su SQL es el que se aplicó; por eso `supabase db push` no encuentra nada pendiente. Toda migración nueva se crea con su propia versión y nunca se editan las aplicadas.

## Reglas de acceso

| Quién                                 | Puede                                                                                                                                                                                                             |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitante (sin sesión)                | Leer categorías, etiquetas y productos con `is_active = true`, sea cual sea su stock. **No puede leer las columnas `stock` ni `stock_status`** (privilegios por columna; el stock no se muestra al cliente, v2.4) |
| Usuario con sesión sin rol            | Lo mismo que el visitante                                                                                                                                                                                         |
| Admin (`app_metadata.role = 'admin'`) | Ver todos los productos; crear, editar y borrar productos, sus categorías y etiquetas; subir imágenes                                                                                                             |
| Categorías                            | Nadie las edita por API en el MVP (fase 2)                                                                                                                                                                        |

## Uso desde el frontend

```ts
// Catálogo con búsqueda, filtro, orden y paginación
const { data, count } = await supabase
  .rpc('search_products', { q: 'bujia', category_slug: 'electrico' }, { count: 'exact' })
  .select('id, sku, name, price, image_path, created_at')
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
const { data: facetas } = await supabase.rpc('catalog_facets', { category_slug: 'cascos' });

// Marca o modelo (etiquetas): basta con que el producto tenga una de las indicadas
const { data: vini } = await supabase
  .rpc('search_products', { category_slug: 'motor', filter_tags: ['VINI', 'NGK'] })
  .select('id, sku, name, price');

// Revalidación del carrito antes de abrir WhatsApp: solo visibilidad y precio (v2.4).
// Usar id (el SKU puede repetirse); nada de stock: no se muestra al cliente.
const { data: vigentes } = await supabase
  .from('products')
  .select('id, sku, name, price')
  .eq('is_active', true)
  .in('id', idsDelCarrito);

// Administración: alerta de SKU duplicados
const { data: duplicados } = await supabase.from('admin_duplicate_skus').select('*');

// URL pública de una imagen
const url = supabase.storage.from('product-images').getPublicUrl(product.image_path).data.publicUrl;
```

## Administradores

Correos autorizados (tabla `private.admin_emails`, no expuesta en la API):

- picadof202@gmail.com
- james.rivera.nunez@gmail.com

El trigger `trg_assign_admin_role` agrega `app_metadata.role = 'admin'` cuando uno de esos correos
queda confirmado (al aceptar la invitación). Un correo que no está en la lista nunca recibe el rol.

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

## Pendiente (manual en el dashboard)

1. ~~Desactivar el registro público~~ (hecho).
2. **Authentication → URL Configuration**: definir la URL del sitio (Site URL) y las Redirect URLs.
   Mientras no exista el frontend, el enlace de la invitación lleva a `http://localhost:3000`.
3. **Authentication → Users → Invite user**: invitar a picadof202@gmail.com y james.rivera.nunez@gmail.com.
   El rol se asigna solo al aceptar la invitación.
