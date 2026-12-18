# CLAUDE.md — Motorepuestos Canos (sitio web y administración)

Catálogo web de repuestos de moto con carrito de cotización que se envía por WhatsApp, y un panel `/admin` para mantener productos. **No es una tienda en línea**: no cobra, no reserva y no descuenta inventario.

## Antes de trabajar

1. Lee `docs/PLAN_DE_DESARROLLO.md`: la tabla **Estado** y la **Bitácora** dicen en qué fase vamos.
2. Sigue el **protocolo de fase** del plan (rama `fase-N-nombre`, verificación, documentación, bitácora).
   - **Verificación que detiene todo (regla del usuario, 15-dic):** lint, typecheck, pruebas y build se corren encadenados de modo que **cualquier código de salida distinto de cero detenga lo que sigue** (`&&` o `set -e`), por ejemplo `npm run lint && npm run typecheck && npm test && npm run build && git push origin master`. **Nunca** se decide si pasó buscando texto en la salida (`grep "Tests "`, `tail`): una tubería devuelve el código del último comando y oculta la falla. **Si cualquier verificación falla, no se hace push a `master`** (publica el sitio): se investiga, se corrige en una rama y se vuelve a pedir aprobación.
3. Ante dudas de negocio, la fuente de verdad es `docs/requerimientos/Motorepuestos_Canos_Requerimientos_MVP_v2.13.md`. Si algo no está ahí o se contradice, **pregunta**; no agregues alcance (sección 16).
4. Diseño: `docs/referencia-diseno/` (HTML y capturas). Si el diseño y los requerimientos no coinciden, mandan los requerimientos.

Órdenes habituales del usuario: «Ejecuta la fase N» · «Continúa donde quedamos» · «Actualiza la documentación».

## Decisiones que requieren aprobación

Antes de hacer cualquiera de estas cosas, presenta la propuesta (**qué, por qué, impacto, alternativas**) y espera la **aprobación explícita** del usuario. Una aprobación vale solo para lo que se aprobó; no se extiende a acciones parecidas posteriores.

1. Aplicar migraciones o modificar o borrar datos en Supabase (cualquier proyecto o rama). Las consultas de solo lectura no requieren aprobación.
2. Hacer push o merge a `master` (**publica producción** en Cloudflare), adelantar `release/qa` (Vercel, respaldo), o reescribir historial (rebase, force push).
3. Agregar dependencias nuevas o actualizar alguna a una versión mayor.
4. Interpretar un requerimiento ambiguo o contradictorio, o hacer algo que no esté en los requerimientos o en el plan (alcance nuevo, reglas de negocio, estructura de categorías).
5. Textos que ve el cliente y que no estén definidos en los requerimientos (avisos, advertencias, mensajes de WhatsApp).
6. Borrar archivos del repositorio o cambiar la estructura de carpetas o la arquitectura.
7. Cambiar variables de entorno, claves, configuración de Supabase Auth o servicios externos con costo.

Sí se puede sin preguntar: código y pruebas dentro de la fase en curso, commits (y push) en la rama de la fase, y actualizar la documentación que refleje lo que ya se aprobó.

## Documentación siempre al día

Cada cambio que afecte requerimientos, arquitectura, base de datos o el plan se refleja en el mismo trabajo:
requerimientos (nueva versión con fila en el historial), `docs/arquitectura/*.drawio`, `supabase/README.md`, `docs/PLAN_DE_DESARROLLO.md` (estado y bitácora) y este archivo si cambian reglas o comandos.

## Stack

React + TypeScript (estricto) + Vite · React Router · TanStack Query · Zustand (carrito, con `persist`) · React Hook Form + Zod · CSS Modules + variables CSS · Vitest + Testing Library · Playwright + axe (fase 9, solo desarrollo) · Supabase (Postgres, Auth) · Cloudflare Workers (sitio y `/api/fotos`) y R2 (fotos de productos, desde el 18-dic).

## Arquitectura: screaming architecture + responsabilidad única

Las carpetas de `src/` nombran capacidades del negocio:

```
src/
  app/            router, providers, layout raíz, 404
  home/ about/ contact/
  catalog/        listado, búsqueda, secciones, filtros, cascos
  product-detail/
  cart/           carrito y persistencia
  quote/          revalidación y WhatsApp
  admin-auth/     login, guardia de rol, invitación
  admin-products/ listado, formulario, imágenes, visibilidad, SKU duplicados
  shared/         ui/ layout/ supabase/ format/ config/
  styles/         tokens.css y globales
```

Dentro de cada módulo: `components/` (solo presentación) · `hooks/` (orquestación) · `services/` (una función por consulta a Supabase) · `model/` (tipos y reglas puras) · `pages/` · `index.ts` (API pública).

Reglas de dependencia (las hace cumplir ESLint con `no-restricted-imports` en `eslint.config.js`; si se crea un módulo nuevo, agregarlo a `BUSINESS_MODULES`):

- `components/` no llama a Supabase ni a `services/`.
- `model/` no importa React ni Supabase.
- Un módulo solo importa de otro a través de su `index.ts`.
- `shared/` nunca importa módulos de negocio.
- Un archivo, una responsabilidad; componentes de ~150 líneas como máximo.

## Convenciones

- Identificadores en inglés; textos de la interfaz, comentarios y documentación en español.
- `PascalCase.tsx` + `PascalCase.module.css`; hooks `useX.ts`; servicios `verbo-sustantivo.ts`.
- Commits convencionales: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`.
- Datos del negocio (WhatsApp, segundo teléfono, dirección, mapa, horario, correo, redes) solo en `src/shared/config/business.ts`; textos, cifras y fotos institucionales solo en `src/shared/config/content.ts`. Lo que no se publica va en `null` y **no se muestra** (nada de «[pendiente]», relleno ni datos inventados). Qué falta y en qué formato: `docs/CONTENIDO_PENDIENTE.md`.
- Variables de entorno validadas en `src/shared/config/env.ts`; nunca se leen sueltas.

## Reglas de negocio que el código no puede romper

- **Precio:** `products.price` es el precio final en colones con **IVA incluido, en todos los productos y sin excepciones** (requerimientos v2.6: la exoneración es solo de compra del negocio y no se refleja en la web). El frontend **nunca** calcula IVA (la columna `tax_rate` se eliminó en la migración `20261205030636_quitar_tax_rate`). Donde el sitio hable de impuestos dice «IVA incluido». Formatear siempre con `formatColones()` (₡, sin decimales).
- **Tono:** el sitio tutea al cliente (tú) en todos sus textos.
- **Publicación:** la decide **solo el administrador** con `is_active`. Las existencias nunca ocultan ni publican. Todo producto nuevo nace oculto (a mano en el panel, salvo que el administrador encienda el interruptor antes de guardar; desde el Excel, siempre), y una actualización del inventario nunca cambia la visibilidad de los existentes (v2.7).
- **Stock:** **no se muestra al cliente de ninguna forma** (requerimientos v2.4): ni cantidad, ni advertencias, insignias o textos de disponibilidad; positivo, 0 o negativo, todos los productos se ven igual. El visitante no tiene permiso sobre `stock` ni `stock_status` (privilegios por columna) y `search_products` no los devuelve; pedirlos como visitante da error de permisos. Solo el panel del administrador muestra y filtra existencias. La disponibilidad se confirma por WhatsApp.
- **SKU:** puede repetirse; el admin ve una alerta (`admin_duplicate_skus`). Identifica productos por `id`, nunca por SKU.
- **Descripción:** opcional; solo la escribe el administrador. El sistema no genera descripciones.
- **Carrito:** cantidades enteras positivas; subtotal = precio × cantidad; total = suma. Persiste en localStorage.
- **Antes de WhatsApp:** revalidar el carrito contra la base (sigue visible —si no, se quita— y con el mismo precio —si cambió, se actualiza—; el stock no interviene ni genera avisos). Si cambió algo, actualizar, explicar y pedir confirmación; luego el aviso de condiciones (RF-21).
- **WhatsApp:** `https://wa.me/50685655646` con el mensaje de la sección 9. Nunca decir «solicitud enviada».
- **Seguridad:** la protección está en RLS (`app_metadata.role = 'admin'`). Ocultar pantallas no es seguridad. La clave de servicio de Supabase **jamás** va al frontend ni al repositorio. Las fotos se suben y borran solo por `/api/fotos` (el Worker verifica el JWT y el rol); no hay claves de R2 en el sitio ni en el repositorio.
- Un solo local, sin sucursales.

## Base de datos (Supabase `uqcqafnyiguwrgykbqxx`)

Detalle en `supabase/README.md`. Lo esencial:

- Tablas: `products`, `categories` (árbol: secciones → categorías → subcategorías), `product_categories`, `tags`, `product_tags`.
- RPC `search_products(q, category_slug, filter_sizes, filter_colors, filter_tags)`: búsqueda sin tildes y filtro por marca o modelo; orden y paginación con PostgREST (`.order()`, `.range()`, `count: 'exact'`).
- RPC `catalog_facets(category_slug)`: tallas, colores y etiquetas frecuentes para filtros.
- RPC `admin_products(category_ids?)`: productos con `stock` y `stock_status` para el panel; solo administradores (si no, error 42501). El filtro por categoría va en `category_ids` (la categoría y sus subcategorías): PostgREST no filtra por relaciones embebidas sobre el resultado de una función. **Nadie, ni el administrador, lee `stock` directamente en la tabla**: el panel lo lee con `admin_products()` (con `.select()`, filtros, `.order()`, `.range()`, `count` y relaciones embebidas). El formulario guarda el stock **siempre como valor absoluto** y el `.select()` después de guardar no pide `stock`. `admin_duplicate_skus` no devuelve filas a quien no es administrador.
- Fotos de productos: **Cloudflare R2** (bucket `product-images`, dominio `img.motorepuestoscanos.com`) desde el 18-dic, con la misma ruta de `image_path`. El bucket `product-images` de Supabase Storage queda como respaldo hasta que se apruebe retirarlo; el panel ya no escribe ahí.
- Tipos generados: `src/shared/supabase/database.types.ts`. Si cambia el esquema, regenerarlos con `npm run types` (requiere `npx supabase login`; sin sesión, la CLI deja el archivo vacío: restaurarlo y usar `generate_typescript_types` del MCP de Supabase).
- Cambios de esquema: **nueva migración** en `supabase/migrations/` (nunca editar las aplicadas) y actualizar `supabase/README.md`.

## Identidad visual

Tokens en `src/styles/tokens.css` (los componentes usan solo variables). Paleta en la sección 11 de los requerimientos. Acción primaria: Rojo Canos `#D61118` (hover `#B30E14`) con texto `#FDFDFD`. Encabezado, pie, barra del panel e inicio de sesión: claros en modo claro y `#040302`/`#1E0E0F` en oscuro (v2.8). Enlaces y acentos: `#6A3433`. Fondos: `#FDFDFD`, `#D9E0DF`, superficie `#EEF2F1`. Texto secundario `#56615C`. Tipografías: Barlow Semi Condensed (títulos) y Barlow (texto). Contraste mínimo 4,5:1; Walrus y Femme Fatale nunca para texto sobre fondo claro. Logos: `public/logo-canos-claro.webp` (letras negras, modo claro) y `public/logo-canos-oscuro.webp` (letras blancas, modo oscuro), 282 × 128; originales en `data/contenido/` (fuera de Git). `LogoImage` de `@/shared/layout` elige el archivo según el tema activo. **Recuadro de la foto del producto (v2.12):** claro en los dos temas (`--bg-product-photo`: `#EEF2F1` en claro, `#D9E0DF` en oscuro) con `--filter-product-photo` (sombra que sigue el contorno de las fotos sin fondo) y `--text-on-product-photo`; lo usan `ProductThumb` (tarjeta, ficha, carrito, lupa, panel), la vista previa del encuadre y el campo de foto. Nunca `--bg-surface` para una foto de producto.

## Comandos (disponibles desde la fase 1)

```
npm install        # dependencias
npm run dev        # servidor local (http://localhost:5173)
npm run build      # compilación de producción
npm run lint       # ESLint, incluidas las reglas de dependencia
npm run typecheck  # tsc --noEmit
npm test           # Vitest
npm run format     # Prettier
npm run types      # regenerar tipos de Supabase
npm run import:inventory -- --dry-run   # fase 8: reporte de la carga del inventario (no toca la base); --apply / --rollback <lista>
npm run migrate:images -- --dry-run     # 18-dic: copia de las fotos a R2 (ver su README); --apply / --rollback, con aprobación
npx playwright install chromium firefox webkit   # una vez: navegadores de las pruebas E2E (fuera del repositorio)
npm run test:e2e   # fase 9: Playwright contra el build de producción y la base real
# contra un sitio publicado: E2E_BASE_URL=https://motorepuestoscanos.vercel.app E2E_EXPECT_NOINDEX=true npm run test:e2e
# contra un Preview protegido de Vercel: además E2E_STORAGE_STATE=<archivo con la cookie de un enlace para compartir> (fuera del repositorio)
```

Piezas compartidas ya disponibles: `@/shared/ui` (Button, ButtonLink, IconButton, Input, Select, Checkbox, Switch, Badge, Spinner, EmptyState, Modal, Drawer, SectionHeader, ToastProvider/useToast, cx), `@/shared/layout` (Header, Footer con `sections`, MobileMenu, Logo, LogoImage, ThemeToggle, useTheme), `@/shared/config` (env, business, content, `photo()`, routes, mainNavigation, whatsappUrl), `@/shared/format` (formatColones), `@/shared/supabase` (`getSupabase()`, tipos). `Modal` admite `focusKey`: si el contenido cambia de paso sin cerrarse, el foco pasa al nuevo paso.

Pruebas: nunca usan la red (`src/test/setup.ts` simula `fetch`); se simulan los `services/` del módulo con `vi.mock`. `renderWithProviders` (`@/test/render`) da TanStack Query sin reintentos, router en memoria y `data-testid="location"` con la URL actual. En diálogos (`Modal`, `Drawer`), `data-autofocus` marca el elemento que recibe el foco al abrir.

Catálogo (fase 2): `@/catalog` exporta `CatalogPage` (con `renderProductActions` para las acciones de cada tarjeta), `HeaderSearch` (lupa, la monta `PublicLayout`) y piezas reutilizables (`ProductThumb`, `catalogHref`, `useCategoryTree`, `findCategoryPath`, `getProductImageUrl`). El catálogo no depende del carrito: la app (`src/app/routes.tsx`) inyecta el botón «Agregar» y la consulta por WhatsApp.

Carrito (fase 3): `@/cart` exporta `CartPage`, `AddToCartButton`, `QuantityStepper`, `useAddToCart` (agrega y avisa con «Ver carrito»), `useCartCount` y `toCartProduct`. El estado vive en `cart/store` (Zustand + `persist`, clave `canos-cart-v1`); las reglas en `cart/model` (cantidad entera 1–999). Fuera del módulo, las pruebas revisan el carrito leyendo `localStorage`. `@/product-detail` exporta `ProductDetailPage`.

Consulta por WhatsApp (fase 4): `@/quote` exporta `CartQuote` (botón «Consultar disponibilidad por WhatsApp» del carrito; `routes.tsx` lo pasa a `CartPage` por `quoteAction`) y `ProductQuote` (consulta individual; `variant="full"` en la ficha, `"icon"` en la tarjeta). Flujo del carrito (`useCartQuote`): verificando → cambios (si un producto se ocultó, se quita; si cambió el precio, se actualiza y se pide confirmar) → «Antes de continuar» (RF-21) → «Abrimos WhatsApp con tu mensaje». La consulta individual va directo al aviso de condiciones y nunca toca el carrito. El carrito se conserva tras abrir WhatsApp (v2.5). `quote/services/get-current-products` lee `id, sku, name, price` de los productos visibles por id; `quote/model` tiene la comparación (`revalidation`), los mensajes de la sección 9 (`messages`) y `can-quote`. El botón de WhatsApp es un enlace real (`<a target="_blank">`) para que el navegador no lo bloquee.

Sitio corporativo (fase 5): `@/home` exporta `HomePage` (recibe `renderProductActions`, igual que el catálogo); `@/about` exporta `AboutPage` y `AboutSummary`; `@/contact` exporta `ContactPage` y `ContactSection`. Los componentes reciben los datos por props (`info`, `about`, `slides`…) y las páginas los toman de `business` y `content`. `@/catalog` suma `ProductCard`, `useRecentProducts` y `CatalogSectionLinks` (la app la pasa al pie). Pruebas con datos completos y en `null`: fixtures en `src/test/site-fixtures.ts`; para componentes que leen la configuración directamente se simula `@/shared/config` con un getter (ver `src/home/pages/HomePage.test.tsx`).

Acceso al panel (fase 6): `@/admin-auth` exporta `AuthCallbackRedirect` (lo monta `RootLayout`: un enlace de correo que vuelve a otra página guarda la sesión y lleva a definir la contraseña) y `loadAdminScreens()`, que carga en diferido `admin-screens.ts`: `AdminSessionRoute` (sesión de todo /admin), `ProtectedShell` (`RequireAdmin` + barra del panel), `AdminLoginPage`, `SetPasswordPage` (`/admin/definir-clave`, destino de invitación y recuperación) y `ResetPasswordPage` (`/admin/recuperar-clave`). `AuthCallbackRedirect` importa sus archivos directamente (no los índices de `hooks/` y `services/`) para no arrastrar el panel al paquete inicial. `@/shared/supabase` lee el enlace de autenticación antes de crear el cliente (`initialAuthCallback`). El rol se lee de `app_metadata.role`; una cuenta sin rol no conserva la sesión. Las pruebas simulan `admin-auth/services` (ver `src/admin-auth/pages/admin-auth.test.tsx`). Configuración de Auth (registro desactivado, URLs, plantillas): `supabase/README.md`. Nunca escribas contraseñas por el usuario: para verificar con cuentas reales, prepara un script que él corre.

Productos del panel (fase 7): `@/admin-products` exporta `AdminProductsPage` (`/admin`) y `AdminProductFormPage` (`/admin/productos/nuevo` y `/admin/productos/:id`); `routes.tsx` los carga en diferido (`lazy`). Lectura con `admin_products(category_ids)` (el filtro por categoría va como parámetro: PostgREST no filtra relaciones embebidas sobre una función); guardado con `admin_save_product` (producto, categorías y etiquetas en una transacción; el id de un producto nuevo lo genera el panel para subir la foto antes). La foto (y su miniatura) se sube primero por `/api/fotos`, que pone el nombre (`products/{id}/{uuid}.{ext}`) y lo devuelve; si guardar falla se borra, y la anterior se borra después de guardar. Un producto nuevo arranca **oculto** con el interruptor destacado, y el mensaje al guardar dice si quedó publicado u oculto (v2.7). Los filtros del listado viven en la URL (`q`, `cat`, `estado`, `stock`, `orden`, `pagina`). Borrar un producto no borra sus etiquetas. Las pruebas simulan `admin-products/services` (ver `src/admin-products/pages/admin-products.test.tsx`).

Carga del inventario (fase 8): `scripts/import-inventory/` (Node + TypeScript sin compilar, sin dependencias; ver su README). Modos `--dry-run` (no escribe), `--apply` y `--rollback <lista>`: lee el Excel por nombre de columna, clasifica en el árbol de la base, reconoce existentes por SKU (solo actualiza precio y stock; excluye SKU repetidos), todo lo nuevo entra oculto y guarda en `data/reportes/` (ignorado: trae costos) el reporte y la lista de lo cargado para revertir. Usa la clave secreta desde `.env.local` (`SUPABASE_SERVICE_ROLE_KEY`, sin `VITE_`; `service_role` tiene permisos sobre `products`, `product_categories` y `categories`, migración 18) y cada carga necesita aprobación; la clave se borra al terminar. Inventario cargado el 5-dic: 14.657 productos (20 visibles). Sus pruebas corren en Node (`// @vitest-environment node`).

Paquete inicial (fase 9): el sitio público no carga nada del panel ni del cliente de Supabase al arrancar. Los `services/` piden el cliente con `const supabase = await getSupabase()` (import diferido, un solo cliente; `index.html` lo anuncia con `modulepreload` mediante un plugin de `vite.config.ts`); un service que devuelve una consulta sin ejecutar recibe el cliente como parámetro (`adminProductsQuery`). La URL pública de una foto se arma sin el cliente (`getProductImageUrl`). Zod y React Hook Form solo van en el panel: `env.ts` y el carrito guardado validan a mano. Antes de importar algo pesado desde código que corre al arrancar, medirlo con `npm run build`.

Pruebas de punta a punta (fase 9): `e2e/` con Playwright (`playwright.config.ts`, proyectos `chromium`, `movil`, `firefox`, `webkit`) y `@axe-core/playwright` (WCAG 2.1 AA). Corren contra `vite preview` y la base real: los flujos públicos solo leen (WhatsApp se intercepta) y `admin-products.spec.ts` escribe con un administrador de prueba (`E2E_ADMIN_EMAIL` y `E2E_ADMIN_PASSWORD` en `.env.local`; sin ellas se omite), solo en Chromium, con SKU `E2E-…` que borra al terminar. `e2e/support/public-rules.ts` revisa que el cliente nunca vea existencias ni «solicitud enviada» y que el sitio no pida `stock`. Vitest solo toma `src/`, `scripts/` y `worker/`. **Por defecto el E2E y Lighthouse corren contra el build local**; contra un Preview o el dominio solo cuando el usuario lo pida. Contra el build local no hay Worker (`wrangler dev` necesita `workerd.exe`, que el Control de aplicaciones de Windows bloquea en esta PC): `e2e/support/photo-storage.ts` simula `/api/fotos` y sirve de memoria las fotos subidas (`setupPhotoStorage(page)`, `waitForPhotoUpload`, `readPhoto`); contra un sitio publicado usa el Worker y R2 reales y `deleteLeftoverTestProducts` borra las fotos por `/api/fotos`. Cada corrida de Playwright guarda sus artefactos en `test-results/<fecha>/` (`artefactos/` con traza, captura y video de lo que falla; `informe/` con el HTML): la corrida siguiente no los borra; las carpetas viejas se borran a mano.

**Ramas y publicación (desde el 15-dic):** se trabaja en una rama por tarea y se fusiona en `master` (merge `--no-ff` firmado). **Cada merge o push a `master` publica producción** en `https://motorepuestoscanos.com` (Cloudflare), por eso siempre requiere aprobación. `release/qa` solo alimenta a Vercel (`motorepuestoscanos.vercel.app`), que queda como **respaldo**: se adelanta a `master` solo con fast-forward (`git push origin <commit>:refs/heads/release/qa`) y con aprobación. Después de publicar: esperar el despliegue, repetir la prueba de lo nuevo en el dominio y revisar que no queden datos `E2E-…`.

**Producción (fase 10b, 15-dic): Cloudflare Workers con archivos estáticos**, Worker `motorepuestoscanos-website`, conectado al repositorio con **rama de producción `master`** (build `npm run build`, deploy `npx wrangler deploy`, configuración en `wrangler.jsonc`: `dist/` con fallback de SPA; desde el 18-dic, `main: worker/index.ts` solo para `/api/*` y el binding R2 `PRODUCT_IMAGES`). Variables de compilación en Cloudflare (_Settings → Builds → Variables and secrets_): `VITE_SITE_URL=https://motorepuestoscanos.com`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_WHATSAPP_NUMBER`. Cambiar una variable no recompila sola: hace falta un build nuevo. En Cloudflare: «Always Use HTTPS» activado (`http` → 301 → `https`) y `www` → 301 → dominio sin `www`. Vercel queda como respaldo desde `release/qa`. **El dominio es indexable desde el 15-dic:** el usuario quitó `VITE_NOINDEX` en Cloudflare (`robots.txt` con `Allow: /`, sin `noindex`); Vercel la conserva para no duplicar el sitio en los buscadores. E2E contra el dominio: `E2E_BASE_URL=https://motorepuestoscanos.com npm run test:e2e` (sin `E2E_EXPECT_NOINDEX`).

Publicación (fase 10a): demo temporal en Vercel (`https://motorepuestoscanos.vercel.app`, plan Hobby: **no apto para uso comercial**; decisión pendiente, aunque la producción ya está en Cloudflare). `vercel.json` reescribe las rutas de la SPA a `index.html`. Dos variables **solo de compilación** (las lee `vite.config.ts`, no la app; por eso no pasan por `env.ts`): `VITE_NOINDEX=true` agrega `noindex` y un `robots.txt` con `Disallow: /` (sin ella, `robots.txt` permite indexar; quitarla al publicar el dominio) y `VITE_SITE_URL` vuelve absoluta la `og:image`. Un valor inválido detiene la compilación. `e2e/deploy.spec.ts` revisa la recarga de rutas, la indexación y la imagen.

Ficha con consulta adelantada (fase 10c): el plugin `prefetchProductDetail` de `vite.config.ts` pone en `index.html` (antes del CSS) un script en línea que, en `/productos/<id>`, pide el producto con un GET simple a PostgREST (clave pública en la URL, sin cabeceras: sin preflight de CORS) y anuncia la foto con `preload`. Es `startProductPrefetch` de `product-detail/services/product-prefetch.ts`, serializada con `toString()`: debe seguir autocontenida (sin importaciones ni variables de fuera). `getProduct` toma esa respuesta una sola vez (`take-prefetched-product.ts`) y, si falta, falla o no cuadra, consulta con el cliente como siempre. Las columnas de la ficha viven en una sola lista (`product-detail/model/product-query.ts`), nunca con `stock`. Los Preview de Vercel cargan su barra (`vercel.live`), que mantiene conexiones abiertas: bloquearla al medir con Lighthouse; por ella la prueba axe de Firefox puede agotar el tiempo en un Preview (no en producción). Lighthouse se mide con el método estándar (Chrome nuevo en cada corrida): reutilizar el Chrome deja abiertas las conexiones con Supabase e infla la ficha (91 en vez de 81).

Modo claro y oscuro (RF-51, requerimientos v2.8): el tema vive en `<html data-theme="light|dark">` y `src/styles/tokens.css` define los roles (`--bg-page`, `--bg-chrome`, `--text-link`, `--status-*`…) para los dos. **Los componentes usan solo roles, nunca colores de la paleta ni valores fijos**: si falta un rol, se agrega en los dos temas y se verifica el contraste (4,5:1). Por defecto sigue `prefers-color-scheme`; la elección del visitante se guarda en `localStorage` (`canos-theme`, siempre con try/catch) y gana al sistema. `src/shared/layout/theme/`: reglas puras (`theme.ts`), `useTheme` (`useSyncExternalStore`; sincroniza todos los botones) y `ThemeToggle` (`variant="icon"` en encabezado y panel, `"full"` en el menú móvil). El plugin `applyThemeEarly` de `vite.config.ts` pone `initTheme` (`theme-script.ts`, autocontenida como el prefetch) en `index.html` después de las `theme-color` y antes de cualquier CSS; la compilación falla si el orden cambia. jsdom no trae `matchMedia`: las pruebas lo simulan con `vi.stubGlobal` (ver `theme.test.ts`). E2E: las revisiones de axe corren en los dos temas (`test.use({ colorScheme })`) y `e2e/theme.spec.ts` revisa el botón, el logo, `theme-color` y que no haya parpadeo.

Contenido del negocio (5-dic): fotos de Quiénes somos en `content.about.photos` con `photo(base, alt)` → WebP 4:3 `public/{base}-{480,800,1200,1600}.webp` **sin EXIF ni XMP** (`src/app/public-images.test.ts` lo vigila; las fotos de teléfono traen GPS). La primera es la principal: carga inmediata y `index.html` la anuncia en `/nosotros` (`about/services/main-photo-preload.ts`, mismo `MAIN_PHOTO_SIZES` de `about/model`); la galería va en diferido. Una foto con personas identificables se publica solo con su permiso (IMG_1557 e IMG_1558 esperan). `business.mapUrl` es «Cómo llegar» (indicaciones a las coordenadas del local) y `business.mapEmbedUrl` el mapa incrustado de Google sin clave de API, que solo monta `/contacto` (`ContactSection showMap`). TikTok usa `TikTokIcon` (lucide no lo trae). Datos finales (v2.9): `business.address` va por partes y `business.openingHours` por grupo de días con horas en 24 h (`opens`/`closes`, `null` = cerrado); en pantalla se leen con `formatAddress`, `formatAddressShort` y `formatOpeningTime` de `@/shared/format`, y el horario con `OpeningHours` de `@/shared/layout` (lista `<dl>`). El correo queda en `null` (decisión del negocio). `LocalBusinessData` (en `PublicLayout`) pone el JSON-LD LocalBusiness que arma `localBusinessJsonLd` de `@/shared/config` con el dominio de la página.

Encuadre de la foto (requerimientos v2.10 y v2.11, sección 21 puntos 19 y 20): al elegir, arrastrar, tomar o pegar una foto, `useImagePicker` la abre (`hooks/load-image.ts`) y `ImageCropper` (`components/ImageCropper/`, `Modal` con `fullScreenOnMobile`) la encuadra al estilo de la foto de perfil: `CropFrame` muestra la foto completa en un área (`crop-area`, recibe los gestos) con un cuadro fijo 1:1 en el centro (`crop-frame`, con la forma de la tarjeta) y lo de afuera oscurecido (rol `--crop-mask`); la foto se posiciona en porcentajes del cuadro y se desborda hacia el área; al confirmar, `hooks/render-crop.ts` genera en un lienzo la imagen que se sube: cuadrada, WebP, 1200 px como máximo (sin agrandar), sin EXIF y con transparencia si se usó «Mostrar completa» (sin WebP en el navegador: PNG o JPEG). La lógica pura (zoom, límites, arrastre, recorte) está en `admin-products/model/crop.ts`; el estado en `useImageCropper` y los gestos (arrastre, pellizco, rueda, teclado) en `useCropGestures`, que en Safari además cancela `touchmove` y `gesturestart/change/end` (la página no se desplaza ni hace zoom) y mide el arrastre con el tamaño del cuadro. No se guarda la original ni coordenadas; las fotos existentes no cambian (para reencuadrar se vuelve a subir). La tarjeta y la ficha siguen con `object-fit: contain`: las cuadradas llenan el marco y las viejas se ven completas. Pruebas: `src/admin-products/pages/image-crop.test.tsx` simula `load-image` y `render-crop` (jsdom no decodifica ni dibuja); `e2e/admin-image-crop.spec.ts` usa una foto de cuatro columnas de colores y comprueba por color que la foto guardada es la zona elegida; en Pixel 7 arrastra y pellizca con toques reales (`e2e/support/touch.ts`, CDP, solo Chromium); en WebKit se omite porque Playwright no simula toques reales ahí (se revisa en un iPhone real). Cada archivo E2E que escribe usa su propio prefijo de SKU (`E2E-PANEL-`, `E2E-FOTO-<proyecto>-`) y `deleteLeftoverTestProducts(credenciales, prefijo)` borra también las fotos.

Quitar el fondo (requerimientos v2.12, sección 21 punto 21): antes del encuadre, `useImagePicker` pasa por el paso «Quita el fondo» (`original`; se salta con `keepBackground`, «Mantener el fondo») y luego encuadra `source` (la original o la sin fondo, con `transparent`). La lógica pura está en `admin-products/model/background.ts` (Lab, detección del color en los bordes con `confidence`, crecimiento de región solo desde los bordes y las zonas tocadas, franja de transición, despill, suavizado, `colorName`); el estado del paso en `useBackgroundRemover` (vista previa sobre la foto reducida a 512 px, calculada en el hilo principal con `useDeferredValue`; herramientas «color» y «zona» con un punto que se mueve con las flechas) y la foto completa (2048 px como máximo) se procesa en `hooks/background.worker.ts` (Worker de módulo de Vite; importa solo `model/background` para que pese ~3 KB) desde `hooks/remove-background.ts`. `hooks/read-pixels.ts` lee y arma los píxeles con el lienzo. Los componentes están en `components/BackgroundRemover/` (`draw-pixels.ts` pinta la vista previa). `render-crop` recibe `sourceTransparent`: sin WebP en el navegador (Safari del iPhone) guarda PNG achicado hasta `TRANSPARENT_PNG_MAX_BYTES` (500 KB). Pruebas: `model/background.test.ts` con fotos sintéticas; `pages/background-removal.test.tsx` simula `read-pixels`, `remove-background` y `draw-pixels` (jsdom no tiene lienzo) y las demás pruebas del formulario pasan por «Mantener el fondo»; `e2e/admin-background.spec.ts` (escritorio y Pixel 7, prefijo `E2E-FONDO-<proyecto>-`) quita el fondo verde de un disco con logo blanco y un hueco que se toca, y revisa los píxeles de la foto guardada. Guía para el negocio: `docs/GUIA_FOTOS_PRODUCTOS.md`.

Entorno de pruebas: `vite.config.ts` pasa `--no-experimental-webstorage` a Node ≥ 22 para que las pruebas usen el `localStorage` de jsdom (lo vigila `src/test/environment.test.ts`). `renderWithProviders` incluye `ToastProvider`. `useToast().showToast` admite `action` (botón) y `key` (reemplaza el aviso anterior con la misma clave).

Fotos en R2 y caché del catálogo (18-dic, requerimientos v2.13): `worker/` es el Worker del sitio (fuera de `src/`, `tsconfig.worker.json`, tipos mínimos escritos a mano en `worker/types.ts`): `/api/fotos` POST (multipart `productId`, `full`, `thumb` → `{ path }`) y DELETE (`?path=`), con el JWT de Supabase verificado por JWKS (ES256) y `app_metadata.role`; un token revocado sigue sirviendo hasta que vence (1 hora, aceptado). `LOCAL_IMAGES_FALLBACK` (solo `wrangler dev`) habilita leer fotos del R2 simulado. `VITE_IMAGES_BASE_URL` (opcional, por omisión `https://img.motorepuestoscanos.com/`; `src/shared/config/images.ts`, la lee también `vite.config.ts`) arma la URL de la foto; la miniatura es la misma ruta con `-400` (`productImageSources` de `catalog/model`); `ProductThumb` la usa en tarjeta (`srcset`), lupa, carrito y panel, y la ficha (`priority`) la grande. `render-crop` devuelve `{ full, thumb }`. La copia en Vercel no sube fotos (no tiene el Worker). Caché: raíces de claves y tiempos en `@/shared/config` (`query-cache.ts`); `createQueryClient` fija 15 min para catálogo, ficha y panel; `AppProviders` guarda en `localStorage` (`canos-query-public-v1`, `buster` = `__BUILD_ID__`, 30 min) **solo** las consultas públicas; `useSignOut` borra lo que no es público; `invalidateProductQueries` (panel) refresca panel y catálogo al guardar, publicar, ocultar o eliminar. Una consulta pública nueva debe usar `queryRoots.catalog` o `queryRoots.productDetail` y **nunca** pedir `stock`. Wrangler: `npx wrangler login` solo para tareas aprobadas en Cloudflare y `npx wrangler logout` al terminar.

## Archivos que no se suben al repositorio

`.env*` (excepto `.env.example`) y `data/` (inventario del negocio con costos y proveedores; se usa localmente en la fase 8).
