# Plan de desarrollo — Motorepuestos Canos (sitio web y administración)

| Dato                 | Valor                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------- |
| Versión del plan     | 1.0 — 3 de diciembre de 2026                                                                  |
| Requerimientos       | `docs/requerimientos/Motorepuestos_Canos_Requerimientos_MVP_v2.7.md`                          |
| Arquitectura         | `docs/arquitectura/motorepuestos-canos-arquitectura-mvp.drawio` (v2.7)                        |
| Base de datos        | Supabase `uqcqafnyiguwrgykbqxx` · `supabase/README.md`                                        |
| Diseño de referencia | `docs/referencia-diseno/` (HTML y capturas de las pantallas) · Figma `Q6wCaH2aymjr3Bfvev88MA` |
| Repositorio          | https://github.com/JamesRiveran/MotoRepuestosCanos-website                                    |
| Carpeta local        | `C:\Users\Laptop\Documents\motorepuestoscanos-website`                                        |

## Cómo usar este plan

- **Para avanzar**, pide a Claude Code: «Ejecuta la fase N del plan de desarrollo».
- **Para retomar** otro día o en otra sesión: «Lee el plan de desarrollo y continúa donde quedamos». La tabla **Estado** y la **Bitácora** al final dicen exactamente dónde se quedó.
- **Una fase a la vez.** No se empieza una fase hasta que la anterior cumpla su «Criterio de terminado», salvo que se indique que pueden ir en paralelo.
- Si durante una fase aparece algo que contradice los requerimientos, **se detiene y se pregunta**; no se inventa alcance (sección 16 de los requerimientos).

### Protocolo de cada fase (lo sigue Claude Code siempre)

1. Leer `CLAUDE.md`, este plan y las secciones de los requerimientos que cita la fase.
2. Cambiar el estado de la fase a 🟡 _En curso_ y crear la rama `fase-N-nombre` desde `master` (la rama principal del repositorio).
3. Ejecutar las tareas en orden, con commits pequeños (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
4. Correr la verificación de la fase (`npm run lint`, `npm run typecheck`, `npm test`, `npm run build` y lo que indique la fase).
5. **Actualizar la documentación** que la fase haya tocado (requerimientos, README, diagrama, este plan).
6. Marcar la fase como ✅ _Terminada_, registrar una entrada en la **Bitácora** y fusionar la rama en `master`.
7. Si la fase queda a medias, dejarla en 🟡 y anotar en la Bitácora qué falta exactamente y cuál es el siguiente paso.

## Estado

| Fase | Nombre                                                         | Estado       | Depende de                       |
| ---- | -------------------------------------------------------------- | ------------ | -------------------------------- |
| 0    | Preparación del repositorio y kit de arranque                  | ✅ Terminada | —                                |
| 1    | Esqueleto del proyecto y sistema de diseño base                | ✅ Terminada | 0                                |
| 2    | Catálogo público: navegación, búsqueda y filtros               | ✅ Terminada | 1                                |
| 3    | Detalle de producto y carrito de cotización                    | ✅ Terminada | 2                                |
| 4    | Consulta por WhatsApp con revalidación                         | ✅ Terminada | 3                                |
| 5    | Sitio corporativo: inicio, Quiénes somos y Contacto            | ✅ Terminada | 2 (puede ir en paralelo con 3–4) |
| 6    | Administración: acceso y protección                            | ✅ Terminada | 1                                |
| 7    | Administración: mantenimiento de productos                     | ✅ Terminada | 6                                |
| 8    | Carga masiva inicial del inventario                            | ⬜ Pendiente | 7                                |
| 9    | Calidad: pruebas de punta a punta, accesibilidad y rendimiento | ⬜ Pendiente | 4, 5, 7                          |
| 10   | Publicación y entrega                                          | ⬜ Pendiente | 8, 9                             |

Leyenda: ⬜ Pendiente · 🟡 En curso · ✅ Terminada · ⛔ Bloqueada (anotar el motivo en la Bitácora).

## Arquitectura del frontend

### Principios

- **Screaming architecture:** las carpetas de primer nivel nombran capacidades del negocio, no tecnologías. Al abrir `src/` se lee qué hace el sistema: catálogo, carrito, cotización, administración.
- **Principio de responsabilidad única (SRP):** cada archivo tiene una sola razón para cambiar. Un componente pinta, un hook orquesta, un servicio habla con Supabase, una función del modelo calcula.
- **La seguridad vive en la base de datos** (RLS); el frontend solo oculta lo que el usuario no puede usar.

### Estructura

```
src/
  app/                        → arranque: router, providers, layout raíz, página 404
  home/                       → inicio corporativo (carrusel, beneficios, destacados, marcas)
  about/                      → Quiénes somos
  contact/                    → contacto y ubicación
  catalog/                    → listado, búsqueda, secciones, filtros, cascos
  product-detail/             → ficha del producto y consulta individual
  cart/                       → carrito de cotización y su persistencia
  quote/                      → revalidación y apertura de WhatsApp
  admin-auth/                 → inicio de sesión, guardia de rol, aceptar invitación
  admin-products/             → listado, formulario, imágenes, visibilidad, alertas de SKU
  shared/
    ui/                       → componentes genéricos sin reglas de negocio (Button, Modal, Badge…)
    layout/                   → encabezado, pie de página, menú móvil
    supabase/                 → cliente único y tipos generados
    format/                   → formato de colones, fechas, slugs
    config/                   → variables de entorno validadas y datos del negocio
  styles/                     → tokens (paleta, tipografía, espaciado) y estilos globales
scripts/
  import-inventory/           → carga masiva inicial (fase 8), se ejecuta en la máquina, nunca en el navegador
```

Cada módulo de negocio repite la misma forma interna:

```
catalog/
  components/   → presentación pura: recibe props, no llama a Supabase
  hooks/        → orquestación: combina servicios, estado y reglas (useCatalogSearch)
  services/     → acceso a datos: una función por consulta (searchProducts, getFacets)
  model/        → tipos y reglas puras, sin React ni Supabase (fáciles de probar)
  pages/        → páginas que conectan hooks con componentes
  index.ts      → API pública del módulo; lo demás es privado
```

### Reglas de dependencia

| Desde                | Puede importar                         | No puede importar                |
| -------------------- | -------------------------------------- | -------------------------------- |
| `components/`        | `model/`, `shared/ui`, `shared/format` | `services/`, Supabase            |
| `hooks/`             | `services/`, `model/`, `shared/`       | componentes de otro módulo       |
| `services/`          | `shared/supabase`, `model/`            | React                            |
| `model/`             | nada (o `shared/format`)               | React, Supabase                  |
| un módulo de negocio | el `index.ts` de otro módulo           | carpetas internas de otro módulo |
| `shared/`            | `shared/`                              | ningún módulo de negocio         |

Estas reglas se hacen cumplir con ESLint (`no-restricted-imports` por capa en `eslint.config.js`) desde la fase 1.

### Tecnologías

| Necesidad          | Elección                                          | Motivo                                                                                 |
| ------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Base               | React + TypeScript (estricto) + Vite              | Definido en los requerimientos.                                                        |
| Rutas              | React Router                                      | `/`, `/productos`, `/productos/:id`, `/carrito`, `/nosotros`, `/contacto`, `/admin/*`. |
| Datos del servidor | TanStack Query                                    | Caché, reintentos y estados de carga sin código repetido.                              |
| Carrito            | Zustand con `persist` (localStorage)              | Estado pequeño, persistente y fácil de probar.                                         |
| Formularios        | React Hook Form + Zod                             | Validación declarativa y reutilizable.                                                 |
| Estilos            | CSS Modules + variables CSS (tokens)              | Un archivo de estilos por componente; la paleta en un solo lugar.                      |
| Pruebas            | Vitest + Testing Library; Playwright en la fase 9 | Unitarias para `model/` y `hooks/`, de punta a punta para los flujos.                  |
| Calidad            | ESLint, Prettier, `tsc --noEmit`                  | Se ejecutan en cada fase.                                                              |

### Convenciones

- Código e identificadores en **inglés**; textos visibles y documentación en **español**.
- Componentes en `PascalCase.tsx` con su `PascalCase.module.css`; hooks `useAlgo.ts`; servicios `verbo-sustantivo.ts`.
- Ningún componente supera ~150 líneas; si crece, se divide.
- Precios siempre con `formatColones()`; nunca se calcula IVA en el frontend (el precio ya es final).
- El stock no se muestra al cliente de ninguna forma (requerimientos v2.4): el sitio público no pide `stock` ni `stock_status`; solo el panel del administrador los usa.
- Textos del negocio (teléfono, dirección, redes) en `shared/config/business.ts`, no repartidos por el código.

---

## Fase 0 — Preparación del repositorio y kit de arranque

**Objetivo.** Dejar la carpeta lista para que Claude Code trabaje con todo el contexto.

**Tareas**

1. Crear la carpeta del proyecto e inicializar Git (rama principal `master`) con `origin` = https://github.com/JamesRiveran/MotoRepuestosCanos-website.git.
2. Copiar `docs/` (requerimientos v1.9, diagrama, este plan, referencia de diseño en HTML) y `supabase/` (migraciones, seed, README).
3. Escribir `CLAUDE.md` con: resumen del negocio, arquitectura y reglas de dependencia, convenciones, comandos, reglas de negocio críticas (stock, IVA, WhatsApp, seguridad) y el protocolo de fases.
4. Crear `.env.example` (URL de Supabase, clave publicable, número de WhatsApp, bucket) y `.gitignore` (incluye `.env*` excepto el ejemplo).
5. Crear el repositorio remoto (GitHub) si se desea.

**Criterio de terminado.** La carpeta contiene `CLAUDE.md`, `docs/`, `supabase/` y `.env.example`; Git tiene el primer commit.

---

## Fase 1 — Esqueleto del proyecto y sistema de diseño base

**Objetivo.** Proyecto que arranca, con herramientas de calidad, tokens de marca y componentes base.

**Requerimientos.** RF-45, sección 11 (identidad visual), RNF-01, RNF-09.

**Tareas**

1. Crear el proyecto con Vite (React + TypeScript), configurar TypeScript estricto y alias `@/`.
2. Instalar y configurar ESLint (con reglas de dependencia entre módulos), Prettier, Vitest y Testing Library. Scripts: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`.
3. `shared/config/env.ts`: leer y validar las variables con Zod; error claro si falta alguna.
4. Mover `supabase/database.types.ts` a `src/shared/supabase/` y crear `client.ts`: cliente único tipado. Agregar el script `npm run types` que los regenere con la CLI de Supabase.
5. `styles/tokens.css`: paleta (sección 11), Rojo Canos como acción, colores de apoyo, tipografías Barlow y Barlow Semi Condensed, espaciados, radios y sombras.
6. Componentes en `shared/ui`: Button (primario, secundario, fantasma), IconButton, Input, Select, Checkbox, Switch, Badge, Modal, Drawer, Spinner, EmptyState, Toast. Cada uno con prueba básica.
7. `shared/layout`: esqueleto del encabezado, pie de página y menú móvil (contenido real en las fases 2 y 5).
8. Router con rutas vacías para todas las páginas y la página 404.
9. TanStack Query y proveedor de notificaciones en `app/`.
10. Logotipo en `public/` desde `docs/marca/` (versión recortada sin teléfono mientras llega el definitivo).

**Verificación.** `npm run lint && npm run typecheck && npm test && npm run build`; `npm run dev` muestra el layout con navegación entre rutas vacías.

**Criterio de terminado.** Todo lo anterior pasa sin errores y los componentes base respetan los contrastes de la sección 11.3.

---

## Fase 2 — Catálogo público: navegación, búsqueda y filtros

**Objetivo.** El cliente encuentra productos por sección, categoría, texto y filtros.

**Requerimientos.** RF-01 a RF-10, RF-32, RF-39, RF-40, RF-41, RF-46, RF-47, RN-02, RN-03, RN-14.

**Tareas**

1. `catalog/services`: `searchProducts` (RPC `search_products` con orden, paginación y conteo), `getCategoryTree`, `getFacets` (RPC `catalog_facets`), `getProductImageUrl`.
2. `catalog/model`: árbol de categorías (secciones → categorías → subcategorías), estado de filtros, opciones de orden. _(v2.4: se quitó el estado de stock; el cliente no lo ve.)_
3. Filtros sincronizados con la URL (`?q=&cat=&orden=&talla=&color=&pagina=`) para poder compartir y volver atrás.
4. Página `/productos`: rejilla de tarjetas, orden (precio ↑↓, nombre, más recientes), paginación, contador de resultados, chips de filtros activos y botón «Limpiar».
5. Navegación por secciones (Motor, Eléctrico, Chasis, Cascos, Equipo del motociclista, Accesorios, Herramientas, Otros repuestos) y migas de pan.
6. En Cascos: filtros por tipo (subcategoría), talla y color, con valores de `catalog_facets`.
7. Lupa del encabezado (RF-46): panel con filtro por sección, resultados inmediatos con retardo de escritura y enlace a «Ver todos».
8. Tarjeta de producto: imagen o imagen genérica, nombre, SKU, precio en colones (v2.4: sin ninguna indicación de stock; en la fase 2 se implementaron advertencias que se quitaron después), botón «Agregar» (se conecta en la fase 3).
9. Estados: cargando (esqueletos), sin resultados con sugerencias (RF-10), error con reintento (RNF-08).
10. Panel de filtros en móvil (hoja inferior).

**Verificación.** Pruebas de `model/` y de los hooks con servicios simulados; revisión manual en escritorio y móvil: buscar «bateria» (sin tilde), filtrar Cascos por talla S, ordenar por precio.

**Criterio de terminado.** Se cumplen los criterios de la sección 14 sobre búsqueda, categorías, orden, productos ocultos solo por el interruptor del administrador y ninguna indicación de stock al cliente (v2.4).

---

## Fase 3 — Detalle de producto y carrito de cotización

**Objetivo.** Ver la ficha de un producto y armar una cotización que persiste.

**Requerimientos.** RF-02, RF-11 a RF-16, RF-18, RN-06, RN-07.

**Tareas**

1. `product-detail`: página `/productos/:id` con imagen, nombre, SKU, precio, descripción (o nada si el administrador no la ha registrado), categorías y etiquetas (sin indicación de stock, v2.4).
2. `cart/model`: funciones puras `addItem`, `updateQuantity`, `removeItem`, `subtotal`, `total`, validación de cantidades enteras positivas. Pruebas unitarias completas.
3. `cart/store`: Zustand con persistencia en localStorage (clave versionada `canos-cart-v1`), guardando id, SKU, nombre, precio e imagen de cada línea.
4. Contador del carrito en el encabezado y aviso al agregar.
5. Página `/carrito` (y panel lateral opcional): líneas con cantidad editable, subtotales, total estimado, leyenda de condiciones (sección 9) y estado vacío.

**Verificación.** Pruebas del modelo (sumas, cantidades inválidas, duplicados del mismo producto); recargar y cerrar el navegador conserva el carrito.

**Criterio de terminado.** Los criterios de la sección 14 sobre carrito y persistencia se cumplen.

---

## Fase 4 — Consulta por WhatsApp con revalidación

**Objetivo.** Enviar la consulta a WhatsApp con datos vigentes y sin prometer nada.

**Requerimientos.** RF-17 a RF-21, RF-33, RN-09, RN-10, sección 9.

**Tareas**

1. `quote/services`: `revalidateCart(ids)` consulta `products` por id (solo visibles) y devuelve `id, sku, name, price`; nada de stock (v2.4).
2. `quote/model`: comparación del carrito contra la base. Resultados posibles: sin cambios, precio cambiado (se actualiza y se pide confirmar), producto oculto o eliminado por el administrador (se quita). El stock no interviene ni genera avisos (v2.4). Pruebas unitarias de cada caso.
3. Flujo: botón «Consultar disponibilidad por WhatsApp» → verificando → si hubo cambios, se actualiza el carrito, se explica qué cambió y se pide confirmar de nuevo → aviso de condiciones (RF-21) → abrir WhatsApp.
4. `quote/model`: constructores de mensaje para el carrito (sección 9.1) y para un producto (sección 9.2), y armado del enlace `https://wa.me/50685655646?text=…`.
5. Consulta individual desde la ficha y la tarjeta, sin tocar el carrito (RF-17).
6. Nunca mostrar «solicitud enviada»: la última pantalla dice que WhatsApp se abrió y que el envío lo hace el cliente.

**Verificación.** Pruebas del modelo; prueba manual cambiando un precio y desactivando un producto en Supabase con el carrito abierto.

**Criterio de terminado.** Los criterios de la sección 14 sobre revalidación, WhatsApp y no confirmar compras se cumplen.

---

## Fase 5 — Sitio corporativo: inicio, Quiénes somos y Contacto

**Objetivo.** Presencia institucional del negocio.

**Requerimientos.** RF-43, RF-44, RF-48, RF-49, RF-50.

**Tareas**

1. `shared/config/business.ts`: nombre, WhatsApp, segundo teléfono, dirección, enlace de Google Maps, horario, correo y redes sociales. `shared/config/content.ts`: textos, cifras y fotos institucionales (carrusel, beneficios, «Cómo funciona», marcas, Quiénes somos). Lo que falta queda en `null` y **no se muestra** (ni relleno ni datos inventados); la lista está en `docs/CONTENIDO_PENDIENTE.md`.
2. Encabezado completo: barra superior de contacto y redes, navegación (Inicio, Productos, Nosotros, Contacto), lupa, carrito y WhatsApp; menú móvil.
3. Inicio: carrusel accesible (pausa, teclado), beneficios, secciones destacadas (incluida Cascos), recién agregados (orden por fecha), «Cómo funciona», marcas, resumen de Quiénes somos y Contacto.
4. Páginas `/nosotros` y `/contacto` (mapa con enlace a Google Maps, sin formularios que pidan datos personales).
5. Pie de página completo.

**Bloqueo posible.** Contenido institucional pendiente (dirección, horario, redes, texto de Quiénes somos, fotos, ubicación). Si no ha llegado, la fase se termina con los espacios preparados y se anota en la Bitácora.

**Criterio de terminado.** RF-43, RF-44 y RF-48 a RF-50 se cumplen con el contenido disponible.

---

## Fase 6 — Administración: acceso y protección

**Objetivo.** Solo los administradores entran a `/admin`.

**Requerimientos.** RF-22, RF-34, RF-35, RN-15, RNF-10, sección 10.

**Tareas**

1. `admin-auth/services`: iniciar sesión, cerrar sesión, sesión actual, rol desde `app_metadata.role`.
2. Página `/admin/login` (correo y contraseña, sin enlace de registro) y mensaje de acceso denegado para cuentas sin rol.
3. Página para aceptar la invitación y definir la contraseña (`/admin/definir-clave`), y recuperación de contraseña.
4. Guardia de rutas `RequireAdmin` y layout administrativo: barra superior como en el prototipo (marca, «Ver catálogo», correo y «Salir»; en móvil, solo marca y «Salir»). Aprobada en lugar de la barra lateral porque el MVP tiene una sola pantalla.
5. Configurar en Supabase la URL del sitio y las URL de redirección para desarrollo (`http://localhost:5173`).

**Verificación.** Probar con una cuenta de prueba sin rol (acceso denegado) y con una cuenta admin; una petición directa a la API sin rol no puede escribir.

**Criterio de terminado.** Criterios de la sección 14 sobre `/admin`, registro público y API protegida.

---

## Fase 7 — Administración: mantenimiento de productos

**Objetivo.** El administrador mantiene el catálogo sin ayuda técnica.

**Requerimientos.** RF-23 a RF-26, RF-28 a RF-30, RF-36, RF-38, RF-42, RN-01, RN-17, RN-19.

**Tareas**

0. **Primero: stock y alerta de SKU duplicados solo para administradores** (opción A, aprobada el 5 de diciembre de 2026). Migración propia, que se presenta y se aprueba antes de aplicarla: `revoke select (stock, stock_status) on products from authenticated` (los permisos de crear y modificar se quedan: RLS ya los limita a administradores) y función `admin_products()` (`security definer`, `search_path` vacío, solo `authenticated`) que falla con error de permisos si `is_admin()` es falso y devuelve los productos con su stock; orden, paginación, filtros y conteo con PostgREST sobre la función. Impacto: el listado, los filtros de existencias, los contadores y el formulario leen con `admin_products()`; guardar sigue con `from('products').insert/update`, pero sin pedir `stock` en el `.select()` posterior (se vuelve a leer con la función). La importación de la fase 8 (SQL) no cambia. Además, la vista `admin_duplicate_skus` (hoy `security_invoker` con `select` para `authenticated`: una cuenta con sesión sin rol puede consultarla) pasa a leerse solo por un administrador. Probar con rollback y como cuenta sin rol, y revisar el asesor de seguridad (puede avisar de una función `security definer` ejecutable por `authenticated`: se documenta que la verificación de `is_admin()` lo cubre).
1. Listado con búsqueda, filtro por categoría, por visibilidad (publicado u oculto) y por existencias (disponible, sin existencias, negativo), paginación y orden. El administrador sí ve el stock real (el cliente no, v2.4).
2. Interruptor de visibilidad en cada fila (RF-38), única forma de publicar u ocultar un producto, con confirmación visual del cambio. Acción masiva para ocultar o publicar varios a la vez (clave: la carga inicial entra toda oculta y se publica por lotes, por ejemplo una categoría completa o los resultados de un filtro).
3. Aviso de SKU duplicados (vista `admin_duplicate_skus`) con enlace a los productos involucrados; nunca se corrige solo.
4. Formulario de producto (crear y editar): SKU, nombre, precio final (IVA incluido; sin campo de tarifa ni de exonerado, requerimientos v2.6), stock (decimal y negativo), descripción opcional, categorías (selector de árbol, varias), etiquetas (crear en línea), talla y colores (los campos se muestran **solo si el producto está en Cascos** o en una de sus subcategorías; para otros productos, la talla o el color se agregan como etiquetas, p. ej. «talla M», «negro»; requerimientos v2.1), visibilidad: el interruptor se muestra **de forma destacada** al inicio del formulario y, en un producto nuevo, **arranca apagado (oculto)**; el administrador decide antes de guardar y el mensaje dice claramente si quedó publicado u oculto (requerimientos v2.7, sección 21 punto 11).
5. Imagen: subir desde computadora, tomar foto o elegir en el móvil, y **pegar desde el portapapeles**; vista previa, validación (JPEG, PNG o WebP, máximo 2 MB, compresión en el navegador si es mayor) y reemplazo.
6. Retirar producto con confirmación (borra el registro y su imagen).
7. Mensajes de éxito y error honestos (RNF-08).

**Verificación.** Crear, editar, ocultar, retirar; stock 0 y −1,5 siguen visibles en el sitio, sin ninguna indicación de stock para el cliente; un producto oculto no aparece aunque tenga existencias; pegar una imagen copiada; crear un SKU repetido muestra la alerta.

**Criterio de terminado.** Criterios de la sección 14 sobre administración, descripciones, SKU duplicados e imágenes.

---

## Fase 8 — Carga masiva inicial del inventario

**Objetivo.** Publicar el inventario real con un script que se ejecuta una vez.

**Requerimientos.** RF-37, sección 15.2, sección 21 (punto 8).

**Tareas**

1. Script en `scripts/import-inventory/` (Node + TypeScript) que lee `data/Inventario_20261204_1250.xlsx` (14.675 artículos; local, ignorado por Git; reemplaza a `Inventario_1.xlsx`). **Lee las columnas por nombre e ignora las desconocidas** (este archivo trae además «Cantidad Minima» y «Limite Descuento», que no se usan). Los 9 SKU repetidos siguen en el archivo; el cliente enviará los SKU nuevos. El clasificador original en Python está en `docs/datos/clasificador/` como referencia.
2. Por artículo: SKU, nombre, precio final = precio de venta 1 × 1,13 para **todos** los artículos (IVA incluido, sin excepciones; requerimientos v2.6), stock tal cual (decimal o negativo), **todos ocultos** (`is_active = false`; decisión del negocio, sección 21 punto 11 y RF-37, requerimientos v2.7), categoría según el clasificador, talla y colores extraídos del nombre **solo para cascos** (cuando sea posible), imagen vacía, descripción vacía. Para los demás productos no se llenan `size` ni `colors` y **no se crean etiquetas automáticas** de talla o color (requerimientos v2.1, sección 21 punto 12).
3. El inventario se carga **completo**; los casos de precio menor al costo y SKU duplicados se registran en un reporte para revisión, sin corregirlos. El reporte no clasifica artículos por IVA (requerimientos v2.6).
4. Modo de prueba (`--dry-run`) que solo genera el reporte; modo real por lotes con reintentos.
5. Usa la clave de servicio **solo en la máquina local** (variable de entorno, nunca en el repositorio ni en el frontend).
6. Reporte final: insertados, omitidos, advertencias.
7. Regla para cualquier carga o actualización futura (requerimientos v2.7, RF-37): todo producto nuevo entra oculto y **una actualización nunca cambia `is_active` de los productos que ya existen**. **El SKU es la llave** para reconocer un producto existente, una vez que el cliente corrija los 9 SKU repetidos; si un Excel trae un SKU repetido (en el archivo o en la base), esas filas **no se actualizan** y se listan en el reporte para revisión del administrador (decisión del 5 de diciembre de 2026; requerimientos v2.7, sección 21 punto 16).
8. Medir el tiempo de `admin_products()` con el inventario completo (14.675 productos): listado del panel con búsqueda, filtros, orden y una página. Si tarda más de ~1 segundo, proponer (con aprobación) agregarle parámetros de búsqueda y paginación a la función.

**Verificación.** Primero contra una rama de Supabase o con `--dry-run`; luego en producción. Conteos coinciden con el Excel.

**Criterio de terminado.** Inventario cargado y reporte entregado al negocio.

---

## Fase 9 — Calidad: pruebas de punta a punta, accesibilidad y rendimiento

**Objetivo.** Comprobar los criterios de aceptación antes de publicar.

**Requerimientos.** Sección 14 completa, RNF-01 a RNF-09.

**Tareas**

1. Pruebas Playwright de los flujos: buscar → agregar → modificar → revalidar → WhatsApp; consulta individual; login admin → crear producto → verlo en el catálogo.
2. Accesibilidad: navegación con teclado, foco visible, etiquetas, contraste (sección 11.3); revisión con Lighthouse o axe.
3. Rendimiento: imágenes con tamaño y carga diferida, división de código para `/admin`, Lighthouse móvil ≥ 85 en rendimiento.
4. Revisión en móvil (375 px), tableta y escritorio; Chrome, Safari y Firefox.
5. Metadatos básicos (título, descripción, Open Graph, favicon).

**Criterio de terminado.** Todas las casillas de la sección 14 marcadas y pruebas en verde.

---

## Fase 10 — Publicación y entrega

**Objetivo.** Sitio público con dominio y administradores activos.

**Tareas**

1. Elegir el alojamiento (Vercel, Netlify o Cloudflare Pages) y conectar el repositorio con despliegue automático desde `master`.
2. Variables de entorno de producción y regla de reescritura para rutas de la SPA.
3. Configurar el dominio (pendiente del negocio) y HTTPS.
4. En Supabase: URL del sitio y URL de redirección de producción.
5. **SMTP propio en Supabase Auth** (Resend con el dominio del negocio, cuando esté definido): el correo por defecto de Supabase tiene un límite de envío muy bajo (se agotó en la fase 6). Probar ahí el enlace de invitación (que llegue a `/admin/definir-clave` y que la cuenta reciba el rol) y la recuperación de contraseña.
6. Invitar a los administradores (picadof202@gmail.com y james.rivera.nunez@gmail.com) y acompañar su primer ingreso.
7. Prueba de humo en producción y entrega de una guía corta de uso del panel.

**Criterio de terminado.** Sitio público en el dominio, administradores con acceso y el PO valida la sección 14.

---

## Pendientes del negocio que pueden bloquear fases

| Pendiente                                                                              | Bloquea                            | Estado                                                              |
| -------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| Logotipo final (SVG o PNG transparente, variante para fondo claro)                     | 1 (se usa recorte provisional), 10 | Pendiente                                                           |
| Dirección, horario, redes sociales, texto de Quiénes somos, fotos y ubicación del mapa | 5 (no bloquea: espacios listos)    | Pendiente: `docs/CONTENIDO_PENDIENTE.md`                            |
| ¿Se muestra el 8557-7350 como segundo teléfono o se elimina?                           | 5 (no bloquea)                     | Pendiente: `secondaryPhone` en `null` hasta que el cliente confirme |
| Clasificación manual de «Otros repuestos» y tipos de casco                             | 8 (no bloquea la carga)            | Pendiente                                                           |
| Dominio y alojamiento                                                                  | 10                                 | Pendiente                                                           |
| Destino de la columna `tax_rate` (requerimientos v2.6)                                 | 7, 8                               | ✅ Resuelto: eliminada (migración `20261205030636_quitar_tax_rate`) |
| Visibilidad inicial de los ~14.600 artículos al cargar el inventario                   | 8                                  | ✅ Resuelto: todo producto nuevo del Excel entra oculto (v2.7)      |

## Bitácora

Una entrada por sesión de trabajo, la más reciente arriba.

| Fecha      | Fase | Hecho                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Pendiente / siguiente paso                                                                                                                                                                                                                                                                                                                        |
| ---------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-05 | 7    | **Fase 7 terminada.** Filtro por categoría: PostgREST no filtra relaciones embebidas sobre el resultado de una función (ni a uno ni a dos niveles), así que, con aprobación, se aplicó `20261205044042_admin_products_por_categoria` (`admin_products(category_ids uuid[] default null)`; probada con rollback; md5 local = remoto; asesor sin avisos nuevos). Script del usuario con la API real: todo OK salvo ese filtro, corregido así. **Prueba en el navegador con la sesión del administrador** (la inició el usuario): filtro Cascos → 1; crear producto de prueba con SKU repetido (aviso en el formulario y en el listado), stock −1,5 (tarjeta «Stock negativo»), categoría, etiqueta nueva y foto pegada (Ctrl+V); nace oculto con el mensaje correcto y el visitante no lo ve; publicado con el interruptor, la ficha pública lo muestra con foto y precio y sin ninguna indicación de stock; editado a stock 0 con foto reemplazada (la anterior se borró de Storage); ocultado por lote con confirmación; retirado con confirmación (producto, foto y relaciones borrados). Casco: talla y colores visibles en el formulario. Correcciones tras la prueba: textos en singular de las acciones por lote y botones con ícono (`leftIcon`). Documentación: requerimientos v2.7 (visibilidad de productos nuevos; el SKU es la llave en actualizaciones, sección 21 punto 16), `supabase/README.md` (migraciones 16 y 17), CLAUDE.md (módulo y regla de publicación), diagrama v2.7. Verificado: lint, typecheck, pruebas y build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Aprobación del merge de `fase-7-productos-admin` a `master`. Pendiente con aprobación: borrar la etiqueta suelta `prueba-claude` (quedó de la prueba). Siguiente: fase 8. Notas: el paquete principal pesa ~820 kB (revisar en la fase 9); borrar productos no borra etiquetas sin uso.                                                           |
| 2026-12-05 | 7    | **Fase 7 en curso.** Tarea 0 aplicada (`20261205035823_stock_solo_administradores`) y verificada por el usuario con la API real (conteo en 229 ms, orden, paginación, filtros, relaciones embebidas, denegaciones); el filtro por categoría anidado a dos niveles falla sobre la función, así que el panel usa uno de un nivel (`filtro:product_categories!inner(category_id)`, pendiente de confirmar con el script corregido o en el navegador). Código del panel: listado, filtros en la URL, visibilidad individual y por lotes (con confirmación para todo el filtro), aviso de SKU repetidos, formulario, fotos (archivo, cámara, arrastre, pegado; compresión) y eliminar; carga diferida. Con aprobación: migración `20261205042348_panel_guardar_producto` aplicada (política de lectura de fotos para el administrador y `admin_save_product`), md5 local = remoto, asesor sin avisos nuevos, tipos al día. **Decisión del cliente (requerimientos v2.7):** el producto creado a mano arranca oculto con el interruptor destacado y el mensaje dice si quedó publicado u oculto; todo producto nuevo del Excel entra oculto y una actualización nunca cambia la visibilidad de los existentes. El usuario confirmó los tres cambios respecto al prototipo (descripción opcional, el stock no oculta, SKU repetido no bloquea). Fase 8: inventario `data/Inventario_20261204_1250.xlsx` (14.675 artículos), columnas por nombre.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Probar el panel en el navegador con la sesión del administrador (la inicia el usuario); cerrar la fase 7 y pedir aprobación para el merge. Actualizaciones del inventario: el SKU es la llave (decidido; ver fase 8, tarea 8).                                                                                                                    |
| 2026-12-05 | 6    | **Fase 6 terminada** (rama `fase-6-acceso-admin`). `admin-auth`: servicios de Supabase Auth (una función por operación), sesión con `AdminSessionProvider`, `/admin/login` sin registro (una cuenta sin rol recibe «Esta cuenta no tiene acceso…» y su sesión se cierra), `RequireAdmin` (sin sesión → ingreso; sin rol → «Acceso denegado»), `/admin/definir-clave` (invitación y recuperación; enlace vencido → pedir otro), `/admin/recuperar-clave` (no revela si la cuenta existe), `AuthCallbackRedirect` (un enlace de correo que vuelve a cualquier página lleva a definir la contraseña) y barra superior del panel (aprobada en lugar de la lateral). **Hallazgos:** (1) el registro público estaba habilitado (`disable_signup: false`) aunque `supabase/README.md` decía que estaba hecho: el usuario lo desactivó el 5-dic junto con Site URL y Redirect URLs (`http://localhost:5173`); (2) el rol de administrador se perdía porque Auth reescribe `raw_app_meta_data` al iniciar sesión: migración `20261205033321_rol_admin_persistente` (aprobada; probada con rollback; asesor sin hallazgos nuevos; SQL local idéntico al remoto). Verificación: en la base (rollback) una sesión sin rol no crea, modifica ni borra productos, categorías ni imágenes y el administrador sí escribe; script del usuario contra la API (contraseñas escritas por él, no guardadas): registro cerrado, admin con rol, cuenta sin rol sin rol y sin poder crear productos (42501) ni subir fotos. Cuentas recreadas con «Add user» (límite de correos de Supabase) y el disparador asignó el rol al crearlas. En el navegador (usuario): el admin entra al panel y la cuenta sin rol ve «Acceso denegado». La cuenta de prueba sin rol se borró al terminar. SMTP propio: fase 10; la vista `admin_duplicate_skus` también la puede consultar una cuenta sin rol: tarea 0 de la fase 7. Pendiente: la cuenta sin rol todavía lee `stock` (tarea 0 de la fase 7, opción A aprobada); aviso de Auth «Leaked Password Protection Disabled» por decidir; invitar a picadof202@gmail.com. Plantillas de correo en español y «Email OTP Expiration» de 24 h en `supabase/README.md`. Verificado: lint, typecheck, pruebas y build. | Siguiente: fase 7 (empieza por la tarea 0).                                                                                                                                                                                                                                                                                                       |
| 2026-12-05 | —    | **Se elimina `tax_rate`** (rama `db-quitar-tax-rate`, con aprobación). Antes de escribirla: `catalog_facets` es la única función que llama a `search_products` y solo usa `id`, `size` y `colors`; la dependencia no está registrada, así que el `drop` no la bloquea. Migración `20261205030636_quitar_tax_rate`: recrea `search_products` sin `tax_rate` (derivada de la anterior, solo cambian dos líneas; mismos parámetros, lógica y permisos: `revoke` a `public`, `execute` a `anon` y `authenticated`) y borra la restricción y la columna. Probada primero dentro de un bloque que termina en error (rollback) midiendo como `anon` antes y después: resultados idénticos y todo revertido. Aplicada y probada como `anon`: «bateria» y «BATERÍA» → 1, sección Motor → 7, Cascos → 1, etiqueta 20W50 → 1, casco talla S color Blanco → 1, `catalog_facets` (1 talla, 2 colores, 30 etiquetas frecuentes; en Cascos S, Azul/Blanco y 3 etiquetas), escape de `%` intacto, `stock` y `stock_status` denegados; asesor de seguridad sin hallazgos (antes tampoco). SQL local idéntico al del historial remoto (md5). Tipos: la CLI no tiene sesión (dejó el archivo vacío; se restauró) y se regeneraron con el MCP: solo salen las 4 líneas de `tax_rate`. Requerimientos 2.6.1 (sección 20), `supabase/README.md`, diagrama v2.3, CLAUDE.md y este plan. Verificado: lint, typecheck, 49 archivos y 205 pruebas, build. Fusionada en `master` con push.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Siguiente: fase 6.                                                                                                                                                                                                                                                                                                                                |
| 2026-12-04 | 5    | **Fase 5 terminada.** Aprobados los textos del carrusel, los beneficios y «Cómo funciona», los títulos de sección y los límites de las fotos; el sitio tutea al cliente en todos sus textos (revisado). Beneficio de precios: «Precios en colones: IVA incluido». **Corrección de regla del cliente (requerimientos v2.6): todos los precios publicados incluyen IVA; la exoneración es solo de compra del negocio y no se refleja en la web.** Sitio: el pie dice «Precios en colones, IVA incluido» (la ficha, el carrito, el aviso y el mensaje de WhatsApp ya decían «IVA incluido»); comentarios de código al día; el frontend no usa `tax_rate`. Requerimientos v2.6 (RN-13, fila Precio de la sección 6, sección 15 —moneda e impuestos, precios e IVA, puntos por confirmar—, sección 19, sección 20 y punto 8 de la sección 21; decisión 15), v2.5 borrada y referencias al día. Plan: la fase 7 ya no tiene campo de tarifa de IVA ni exonerado; la fase 8 calcula todos los precios como precio de venta 1 × 1,13 y su reporte no clasifica por IVA. CLAUDE.md (precio con IVA incluido sin excepciones, `tax_rate` sin uso, tono de tú), `supabase/README.md`, referencia de diseño y `docs/CONTENIDO_PENDIENTE.md` al día. Base de datos sin cambios: consulta de solo lectura para la propuesta sobre `tax_rate` (los 20 productos tienen 13; solo `search_products` la devuelve; ninguna vista depende de ella). Verificado: lint, typecheck, 49 archivos y 205 pruebas, build. Con aprobación: fusionada `fase-5-sitio-corporativo` en `master` y push.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Decidir qué hacer con `tax_rate` (propuesta presentada: eliminarla con una migración que recree `search_products`, o dejarla fija en 13); no se crea ni aplica ninguna migración sin aprobación. Siguiente: fase 6 cuando el usuario lo indique. Contenido del negocio: `docs/CONTENIDO_PENDIENTE.md`.                                            |
| 2026-12-04 | 5    | **Fase 5 lista, pendiente de aprobación** (rama `fase-5-sitio-corporativo`). Antes: formato de Prettier en CLAUDE.md y este plan (solo formato, verificado). Contenido centralizado: `business.ts` (tipo `BusinessInfo`; dirección, `mapUrl`, horario como lista de líneas, correo, redes y `secondaryPhone` para el 8557-7350, todo en `null`) y el nuevo `content.ts` (carrusel, beneficios, «Cómo funciona», marcas, secciones destacadas, Quiénes somos y fotos); lo que está en `null` no se muestra. `docs/CONTENIDO_PENDIENTE.md` lista cada dato con su campo, formato y lugar. Inicio: carrusel accesible (pausa, flechas del teclado, puntos, sin avance con movimiento reducido ni al pasar el puntero o el foco), beneficios, «Explora por sección» desde la base con Cascos resaltada, «Recién agregados» (4 más nuevos, con los botones del carrito y WhatsApp), «Cómo funciona», marcas, resumen de Quiénes somos (solo con resumen) y Contacto. `/nosotros` y `/contacto` (tarjetas de contacto y ubicación con «Abrir en Google Maps», sin formularios). Barra superior, menú móvil y pie con íconos de redes; el pie suma «Secciones» (la app inyecta `CatalogSectionLinks`) y los datos nuevos. Piezas compartidas nuevas: `ButtonLink` y `SectionHeader`. Pruebas de los dos casos (datos completos y en `null`) en Inicio, Contacto, Quiénes somos, carrusel, barra superior y pie. Revisado en el navegador (escritorio y 390 px) con la configuración real (todo en `null`) y con datos ficticios temporales (restaurados): sin desbordes ni errores en consola. Verificado: lint, typecheck, 49 archivos y 205 pruebas, build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Esperar la aprobación de los textos propuestos (carrusel, beneficios, «Cómo funciona» y títulos de sección, en `docs/CONTENIDO_PENDIENTE.md`) y del merge a `master`; luego marcar la fase como terminada. Contenido del negocio: completar los campos de `docs/CONTENIDO_PENDIENTE.md` cuando llegue.                                            |
| 2026-12-04 | 4    | **Fase 4 terminada.** Aprobado el texto «Se abrirá WhatsApp con tu consulta ya escrita; solo tienes que enviarla.» para la consulta individual. Revisado en el navegador contra la base real (sin modificar datos; el clic a `wa.me` se interceptó para no salir del sitio): consulta individual desde la tarjeta (escritorio) y desde la ficha (390 px) con «Antes de continuar» → «Abrimos WhatsApp con tu mensaje», mensaje de la sección 9.2 y el carrito intacto; carrito a 390 px con resumen «2 productos · 4 unidades» y ₡37.900, mensaje de la sección 9.1 correcto, carrito conservado; sin desbordes horizontales ni errores en consola. Documentación: requerimientos v2.5 (RF-17, RF-21, sección 5.3, flujo alternativo, sección 15 y decisión 14: la consulta individual muestra el aviso y no toca el carrito; el carrito se conserva tras abrir WhatsApp), v2.4 reemplazada; CLAUDE.md con el módulo `quote` (y sin la mención obsoleta a `StockNotice`); diagrama v2.1; este plan. Verificado: lint, typecheck, 42 archivos y 185 pruebas en verde, build (JS 738 kB, 221 kB gzip). Con aprobación previa: fusionadas en `master` `fase-3-detalle-carrito`, `regla-stock-oculto` y `fase-4-whatsapp`, y push.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Siguiente: fase 5 (sitio corporativo) cuando el usuario lo indique. Sigue pendiente dividir el código (fase 9).                                                                                                                                                                                                                                   |
| 2026-12-03 | 4    | **Fase 4 en curso** (rama `fase-4-whatsapp`, sobre `regla-stock-oculto`). Decisiones aprobadas: textos del prototipo y los nuevos (producto retirado, todos retirados, error, WhatsApp abierto); la consulta individual muestra el aviso «Antes de continuar»; el carrito se conserva tras abrir WhatsApp. Módulo `quote/`: revalidación por id (solo visibilidad y precio), mensajes de la sección 9, flujo verificando → cambios → condiciones → WhatsApp abierto (enlace real, nunca «solicitud enviada»); consulta individual en ficha y tarjeta sin tocar el carrito. 185 pruebas en verde, lint, typecheck y build. Probado en el navegador contra la base real con un carrito simulado en localStorage (precio viejo y producto inexistente), sin modificar datos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Falta: revisar en el navegador los pasos «Antes de continuar» y «WhatsApp abierto» y el móvil, documentar (requerimientos, CLAUDE.md, diagrama), marcar la fase como terminada y pedir aprobación para fusionar.                                                                                                                                  |
| 2026-12-03 | —    | **Cambio de regla del cliente: el stock no se muestra al cliente de ninguna forma** (rama `regla-stock-oculto`, sobre la fase 3). Sitio público: se quitaron las advertencias «Sin existencias, consulte disponibilidad» y «Podría estar agotado» de la tarjeta, la ficha y el carrito (la lupa no las mostraba); se borraron `catalog/model/stock-status.ts` y `StockNotice`; el sitio ya no pide `stock_status` y el carrito ignora el estado que guardaba (misma clave `canos-cart-v1`). Pruebas ajustadas: el catálogo, la ficha y el carrito comprueban que no aparece ninguna indicación de stock y que los servicios no piden columnas de stock. Requerimientos v2.4 (RF-11, RF-32, RF-33, RF-36, RN-14, RN-16, fila Stock de la sección 6, criterios de la sección 14, secciones 15, 20 y 21 con la decisión 13); v2.3 borrada. CLAUDE.md, plan (fases 2, 3, 4 y 7), referencia de diseño, `supabase/README.md` y diagrama al día. Base de datos, con aprobación: migración `20261204054917_stock_oculto_al_publico` (el visitante ya no lee `stock_status` y `search_products` deja de devolverla; el administrador la sigue leyendo); probada como `anon` (búsqueda, filtros y escape intactos; `stock` y `stock_status` denegados) y como `authenticated` (lee ambas); asesor de seguridad sin hallazgos; SQL local idéntico al del historial remoto (md5); tipos actualizados. Verificado: lint, typecheck, 37 archivos y 165 pruebas, build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Siguiente: fase 4 con revalidación solo de visibilidad y precio.                                                                                                                                                                                                                                                                                  |
| 2026-12-03 | 3    | **Fase 3 terminada** (rama `fase-3-detalle-carrito`). Antes: `ajustes-v2-1` y `chore-vitest-4` fusionadas en `master` con aprobación; requerimientos v2.2 (sección 20 con `filter_tags` y etiquetas frecuentes). Node 26: las pruebas veían el `localStorage` experimental de Node en vez del de jsdom; con aprobación se agregó `test.execArgv: ['--no-experimental-webstorage']` (Node ≥ 22) en `vite.config.ts` y una prueba guardia (`src/test/environment.test.ts`). Decisiones aprobadas y registradas en requerimientos v2.3: máximo 999 unidades por producto (RN-06); los productos con advertencia de stock se pueden agregar (RF-11, RF-33); textos del prototipo para ficha y carrito; sin bloque «Más en <categoría>». Módulo `cart/`: modelo puro (`addItem`, `updateQuantity`, `removeItem`, `subtotal`, `total`, cantidades), store Zustand persistido en `canos-cart-v1` (valida lo leído y se sincroniza entre pestañas), página `/carrito` (líneas editables, subtotales, total estimado, leyenda de la sección 9, estado vacío), contador de unidades en el encabezado y aviso «Agregado al carrito» con «Ver carrito» (`Toast` admite `action` y `key`). Módulo `product-detail/`: `/productos/:id` con imagen, SKU, precio, descripción solo si existe, talla y colores si los tiene, etiquetas (enlazan a `?marca=`), migas de pan por la categoría más específica, «También en» para las demás, advertencia de stock, cantidad y «Agregar al carrito»; un id mal formado, oculto o inexistente muestra «no disponible» (se filtra `is_active` además de la RLS). El catálogo no depende del carrito: la app inyecta el botón «+» con `renderProductActions`. Verificado: lint, typecheck, 37 archivos y 167 pruebas en verde, build; contra la base real: agregar desde el catálogo (incluido un producto agotado), contador, recarga conserva el carrito, ficha y producto inexistente; sin errores en consola; 390 px sin desbordes.                                                                                                                                                                                                                                                                 | Botones de WhatsApp en la ficha y el carrito, y revalidación: fase 4. El JS pasó a 730 kB (219 kB gzip): dividir código en la fase 9. `MobileMenu.tsx` tiene un aviso de formato de Prettier anterior a esta fase. Esperar aprobación para fusionar en `master`.                                                                                  |
| 2026-12-03 | —    | **Ajustes por requerimientos v2.1 y pendientes de revisión** (rama `ajustes-v2-1`). CLAUDE.md: nueva sección «Decisiones que requieren aprobación». Requerimientos: v2.1 reemplaza a la v2.0 (archivo v2.0 borrado; CLAUDE.md, README, este plan y la referencia de diseño apuntan a la v2.1). Catálogo: talla y color ya se mostraban solo dentro de Cascos y sus subcategorías; se corrigió que una URL con `talla`/`color` fuera de Cascos aún filtraba y mostraba el chip (`applicableFilters`; si la URL los trae, la búsqueda espera a conocer la categoría); pruebas nuevas. Plan: fase 7 muestra talla y colores solo para productos de Cascos (en otros, como etiquetas); fase 8 extrae talla y colores solo de cascos y no crea etiquetas automáticas. `seed.sql`: solo el casco 23991 conserva `size`/`colors` (la base remota ya la había corregido el usuario). Documentación: la rama principal es `master`. Migraciones alineadas con el historial remoto: el consolidado `20261204020000` se separó en `20261204025812`, `20261204025828` y `20261204025916`, y se renombraron `20261204042121` y `20261204043428`; el SQL de las cinco es idéntico (md5) al de `supabase_migrations.schema_migrations`, así que `supabase db push` no tiene nada pendiente.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Esperar aprobación del usuario para fusionar `ajustes-v2-1` (y `chore-vitest-4`) en `master`; luego la fase 3.                                                                                                                                                                                                                                    |
| 2026-12-03 | 2    | **Fase 2 terminada.** Antes: la fase 1 se fusionó en `master` (estaba solo en su rama) y se revisó `npm audit`: 3 vulnerabilidades solo de desarrollo (`vitest` 3.2.7 → `@vitest/mocker` y `tinypool`), 0 en producción; no hay corrección sin versión mayor (vitest 4.1.12+), queda pendiente de decisión. Fase: migración `20261204050000_filtro_etiquetas_catalogo.sql` (filtro por marca o modelo `filter_tags` en `search_products`, RF-47; etiquetas frecuentes en `catalog_facets`, usadas como sugerencias de la lupa, RF-46), aplicada y probada como `anon`; asesor de seguridad sin hallazgos. Módulo `catalog/`: modelo puro (filtros en la URL `?q=&cat=&orden=&talla=&color=&marca=&pagina=`, árbol de categorías, orden, paginación de 24, advertencias de stock, estado de la lupa), servicios, hooks, página `/productos` (secciones con la rama elegida desplegada, migas de pan, chips y «Limpiar filtros», esqueletos, sin resultados con WhatsApp, error con reintento, hoja inferior de filtros en móvil) y lupa del encabezado (montada por `PublicLayout`; el conector vive en `catalog/pages/HeaderSearch.tsx`). `Drawer` admite `side="top"` y `useDialog` respeta `data-autofocus`. Talla y color solo se muestran dentro de Cascos (RF-41). Verificado: lint, typecheck, 25 archivos y 101 pruebas en verde (las pruebas no usan la red), build correcto; contra la base real: «bateria» sin tilde → 1, Cascos talla S → 1, orden por precio, `stock` denegado al visitante; revisión visual en escritorio y a 390 px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | La tarjeta deja un espacio `actions` para el botón «Agregar» (fase 3) y la consulta por WhatsApp (fase 4); hoy no muestra botones. El JS pasó a 707 kB (212 kB gzip) porque el cliente de Supabase entra por primera vez: dividir código en la fase 9. Decidir si se actualiza `vitest` a 4.x. Siguiente: fase 3 (detalle de producto y carrito). |
| 2026-12-03 | —    | Cambio de regla (requerimientos v2.0): la publicación depende solo del interruptor del administrador; stock 0 o negativo se muestra con advertencia. Migración `20261204040000_visibilidad_solo_por_administrador.sql` aplicada y probada. Tareas de las fases 2, 4, 7 y 8 ajustadas.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Resuelto el 3-dic: la carga masiva entra con todos los productos ocultos. Siguiente: revisar `npm audit` y ejecutar la fase 2.                                                                                                                                                                                                                    |
| 2026-12-03 | 1    | **Fase 1 terminada.** Verificado en la máquina: `npm run lint` sin errores (se corrigió el aviso de Fast Refresh moviendo `describedBy` a su propio archivo), `npm run typecheck` sin errores, `npm test` 17 archivos y 51 pruebas en verde, `npm run build` correcto (JS 443 kB, 139 kB gzip) y `npm run dev` en http://localhost:5173. Observaciones para fases siguientes: `npm audit` reporta 3 vulnerabilidades (1 moderada, 2 críticas) por revisar; ESLint 9 está marcado como obsoleto (evaluar ESLint 10); dividir el código de `/admin` en la fase 9 para reducir el paquete; los avisos de Rollup sobre comentarios de Zod son inofensivos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Revisar `npm audit` y ejecutar la fase 2 (catálogo).                                                                                                                                                                                                                                                                                              |
| 2026-12-03 | 1    | Código de la fase 1 escrito desde el chat (sin acceso a npm): Vite + React 19 + TypeScript estricto; ESLint con reglas de dependencia entre módulos (`no-restricted-imports` por capa); Prettier; Vitest + Testing Library; `env.ts` validado con Zod; `business.ts`, `routes.ts`, `whatsappUrl`; cliente Supabase tipado (tipos movidos a `src/shared/supabase/`); `formatColones`; tokens de marca; 12 componentes en `shared/ui` con pruebas (Button, IconButton, Input, Select, Checkbox, Switch, Badge, Spinner, EmptyState, Modal, Drawer, Toast); encabezado, barra superior, menú móvil y pie de página; router con páginas provisionales por módulo, panel `/admin` separado y 404. Verificado: sintaxis de los 80 archivos, tipos de nuestro código con dependencias simuladas, `formatColones` y validación de entorno. Logos corregidos: los dos son para fondo oscuro.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | En la máquina: `npm install`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, revisar `npm run dev`; corregir lo que falle; borrar `supabase/database.types.ts` y los logos con nombre antiguo; commit y marcar la fase 1 como terminada.                                                                                       |
| 2026-12-03 | 0    | Primer commit hecho por el usuario (firma GPG corregida). Kit escrito en la carpeta local: `CLAUDE.md`, `README.md`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.env.example`, `docs/` (requerimientos v1.9, plan, arquitectura, referencia de diseño, marca, clasificador), `supabase/` (7 migraciones, seed, README, tipos) y `data/` (inventario, ignorado por Git).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Inicializar Git, conectar `origin`, primer commit y push a `master`; luego marcar la fase 0 como terminada.                                                                                                                                                                                                                                       |
| 2026-12-03 | —    | Plan creado. Base de datos alineada con requerimientos v1.9; diseño en Figma.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Ejecutar la fase 0.                                                                                                                                                                                                                                                                                                                               |
