# Contenido del negocio

Datos y fotos del sitio. Cada dato vive en **un solo campo**: si cambia, se edita ese campo y no hay que tocar ningún componente.

- Datos del negocio: `src/shared/config/business.ts` (objeto `business`). Textos, cifras y fotos institucionales: `src/shared/config/content.ts` (objeto `content`).
- Un campo en `null` (o una lista vacía) **no se muestra**: no hay textos de relleno, corchetes ni datos inventados.
- Cada foto lleva un `alt`: una frase corta que describe lo que se ve, para lectores de pantalla.
- **Fotos sin metadatos.** Las fotos de un teléfono traen EXIF con la ubicación GPS. Se publican solo en WebP generados de nuevo, sin EXIF ni XMP: `src/app/public-images.test.ts` falla si algún WebP de `public/` los trae. Los originales (HEIC, PNG) quedan en `data/contenido/`, fuera de Git.
- **Personas identificables:** una foto donde se reconoce a alguien se publica solo con el permiso de esa persona, confirmado por el negocio.
- Después de cambiar un dato: `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`, y una revisión en el navegador (escritorio y móvil, modo claro y oscuro).

## Pendiente del negocio

| Pendiente                                                | Qué hace falta                                                         | Cuando llegue                                                                                                                                                                   |
| -------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fotos **IMG_1557** (fachada del local) e **IMG_1558**    | Confirmación del negocio de que las personas que aparecen dan permiso. | Convertirlas a WebP sin metadatos (480, 800, 1200 y 1600 px) en `public/nosotros/` y agregarlas a `content.about.photos` con su `alt` (los textos nuevos necesitan aprobación). |
| **9 SKU repetidos** del inventario (18 filas sin cargar) | El Excel con esos SKU corregidos.                                      | Carga con `npm run import:inventory` (ver `scripts/import-inventory/README.md` y la fila del plan de desarrollo): necesita una clave secreta nueva y aprobación.                |

Nada más está pendiente. Lo opcional (abajo) no bloquea nada y el sitio no lo muestra mientras esté vacío.

## Datos publicados (`src/shared/config/business.ts`, 5 de diciembre de 2026)

| Dato                          | Campo                                             | Valor                                                                                                                                                                                                                                    | Dónde aparece                                                                                                                                  |
| ----------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| WhatsApp (teléfono principal) | `whatsapp`                                        | 8565-5646. El número para `wa.me` sale de `VITE_WHATSAPP_NUMBER`.                                                                                                                                                                        | Barra superior, encabezado, tarjeta destacada de Contacto, pie y todas las consultas.                                                          |
| Segundo teléfono              | `secondaryPhone`                                  | 8557-7350, enlace `tel:+50685577350`. Solo llamadas: WhatsApp nunca sale a este número.                                                                                                                                                  | Tarjeta «Teléfono» en Inicio y Contacto, línea «Teléfono 8557-7350» del pie.                                                                   |
| Dirección                     | `address` (por partes)                            | «Centro Comercial Arelys, contiguo al Centro de Sonido, San Isidro de El General, Pérez Zeledón, San José, Costa Rica.» Referencia: «Cerca del Complejo Cultural de Pérez Zeledón.»                                                      | Barra superior (solo ciudad y cantón), tarjetas «Dirección» y del mapa, pie. Con dirección, el título de Contacto es «Visítanos o escríbenos». |
| Horario                       | `openingHours` (por grupo de días, horas en 24 h) | Lunes a viernes 7:30 a. m. – 6:00 p. m.; sábado 8:00 a. m. – 4:00 p. m.; domingo cerrado.                                                                                                                                                | Lista accesible (días → horas) en Contacto y en el pie; la barra superior muestra solo los días abiertos.                                      |
| Ubicación                     | `geo`, `mapUrl`, `mapEmbedUrl`                    | Coordenadas del lugar «Motorepuestos Canos» en Google Maps. `mapUrl`: indicaciones; `mapEmbedUrl`: mapa incrustado sin clave de API. El enlace corto que envió el negocio traía el punto de partida de quien lo creó: **no se publica**. | Botón «Cómo llegar» en Inicio y Contacto, mapa incrustado solo en Contacto, «Ver en Google Maps» del pie.                                      |
| Redes                         | `social`                                          | Facebook `https://www.facebook.com/motorepuestoscanoscr/`, Instagram `https://www.instagram.com/repuestoscanos_cr/`, TikTok `https://www.tiktok.com/@canosmotore`.                                                                       | Íconos de la barra superior, el menú móvil y el pie; tarjeta «Redes sociales».                                                                 |
| Correo                        | `email`                                           | **`null` por decisión del negocio (5-dic): no se publica.** No es un pendiente.                                                                                                                                                          | —                                                                                                                                              |

Los mismos datos van a los buscadores como **datos estructurados LocalBusiness** (JSON-LD, `src/shared/config/local-business.ts`), en todas las páginas públicas, con el dominio donde se sirve el sitio.

## Contenido institucional (`src/shared/config/content.ts`)

| Dato                   | Campo              | Estado                                                                                                                                                                                                                                                                                  |
| ---------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Texto de Quiénes somos | `about.paragraphs` | **Publicado (5-dic)**, tal cual: «En Motorepuestos Canos encontrarás cascos, llantas, repuestos y accesorios para tu motocicleta. Trabajamos con marcas reconocidas para ofrecerte productos que se ajusten a tus necesidades.» · «¡Todo lo que buscas para tu moto, en un solo lugar!» |
| Fotos del local        | `about.photos`     | **Publicadas (5-dic)**: cuatro fotos (ver abajo). Cada una con `photo('/nosotros/nombre', 'texto alternativo')`: WebP **4:3** en `public/nosotros/nombre-{480,800,1200,1600}.webp`, sin metadatos. La primera es la principal.                                                          |

### Opcional (no se muestra mientras esté vacío; no bloquea nada)

| Dato                                    | Campo                     | Formato si el negocio lo quiere                                                               | Dónde aparecería                                                                                                              |
| --------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Resumen de Quiénes somos para el Inicio | `about.summary`           | Texto de 2 o 3 líneas aprobado por el negocio.                                                | Bloque «Quiénes somos» del Inicio con el botón «Conoce más sobre nosotros». **Sin resumen, el Inicio no muestra ese bloque.** |
| Años de experiencia                     | `about.yearsOfExperience` | Número entero, p. ej. `15`.                                                                   | «N años de experiencia» en el Inicio y en `/nosotros`.                                                                        |
| Fotos del carrusel                      | `heroSlides[n].image`     | `{ src, alt }`, foto horizontal 16:9 de al menos 1600 px y 400 KB como máximo, sin metadatos. | Fondo de cada mensaje del carrusel (sin foto: fondo negro con anillo rojo).                                                   |
| Marcas que vende el negocio             | `brands`                  | Lista de nombres confirmados por el negocio.                                                  | Franja «Marcas que encontrarás» del Inicio.                                                                                   |
| Logotipo en SVG                         | `public/`                 | SVG transparente, letras negras y blancas.                                                    | Encabezado, pie y panel (los PNG recibidos ya sirven).                                                                        |

## Textos aprobados del sitio

Textos que no dependen de datos del negocio, **aprobados por el usuario el 4 de diciembre de 2026**. El sitio **tutea** al cliente en todos sus textos. Si hay que cambiarlos, se editan en `content.ts` (`heroSlides`, `benefits`, `howItWorks`) y el cambio necesita aprobación (CLAUDE.md, «Decisiones que requieren aprobación», punto 5).

| Dónde               | Campo           | Texto aprobado                                                                                                                                                                                                                                                                                                      |
| ------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Carrusel, mensaje 1 | `heroSlides[0]` | «Taller y motorepuestos» · **Repuestos para tu moto, en un solo lugar** · Busca por nombre, SKU, marca o modelo y arma tu lista para cotizar. · [Ver productos]                                                                                                                                                     |
| Carrusel, mensaje 2 | `heroSlides[1]` | «Consulta por WhatsApp» · **Arma tu lista y consúltala por WhatsApp** · Te abrimos WhatsApp con la lista ya escrita. Un vendedor te confirma la disponibilidad. · [Ver productos]                                                                                                                                   |
| Carrusel, mensaje 3 | `heroSlides[2]` | «Cascos» · **Encuentra tu casco por tipo, talla y color** · Filtra los cascos para ver solo los que te sirven. · [Ver cascos]                                                                                                                                                                                       |
| Beneficios          | `benefits`      | Catálogo en línea: Repuestos ordenados por sección · Consulta por WhatsApp: Te confirmamos la disponibilidad · Precios en colones: IVA incluido · Sin registrarte: No necesitas crear una cuenta                                                                                                                    |
| Cómo funciona       | `howItWorks`    | 01 Busca tu repuesto: Usa la lupa para buscar por nombre, SKU, marca o modelo, o explora las secciones. · 02 Arma tu lista: Agrega al carrito lo que necesitas y ajusta las cantidades. Verás el total estimado. · 03 Consulta por WhatsApp: Envía la lista ya escrita y un vendedor te confirma la disponibilidad. |

Títulos fijos de las secciones (en los componentes, tomados del prototipo): «Escríbenos por WhatsApp», «Catálogo / Explora por sección», «Ver todo el catálogo», «Novedades / Recién agregados», «Ver más productos», «Cómo funciona / Cotiza en tres pasos, sin registrarte», «Marcas que encontrarás», «Nosotros / Quiénes somos», «Conoce más sobre nosotros», «Contacto / Visítanos o escríbenos» (o «Escríbenos» sin dirección), «Ubicación del local», «Cómo llegar» (antes «Abrir en Google Maps»; texto pedido por el usuario el 5-dic), «Cambiar a modo oscuro» / «Cambiar a modo claro» (RF-51).

## Recibido el 5 de diciembre de 2026

Originales en `data/contenido/` (fuera de Git).

| Archivo          | Qué es                                    | Uso en el sitio                                                                                                                                |
| ---------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `canoslogo1.png` | Logotipo de letras blancas (fondo oscuro) | `public/logo-canos-oscuro.webp` (282 × 128) en modo oscuro y en la imagen para compartir `public/og-image.png` (1200 × 630, sobre `#1E0E0F`).  |
| `canoslogo2.png` | Logotipo de letras negras (fondo claro)   | `public/logo-canos-claro.webp` (282 × 128) en modo claro.                                                                                      |
| `IMG_1552.HEIC`  | Interior: mostrador, asientos y llantas   | `/nosotros/local-mostrador` (foto principal). Se ven dos personas y un monitor; el usuario decidió publicarla sin recortes (5-dic).            |
| `IMG_1553.HEIC`  | Cascos junto a la entrada                 | `/nosotros/local-cascos-entrada`. Hay una persona en el borde derecho; publicada sin recortes por decisión del usuario.                        |
| `IMG_1555.HEIC`  | Exhibidor de cascos                       | `/nosotros/local-cascos-exhibidor`.                                                                                                            |
| `IMG_1556.HEIC`  | Pasillo de cascos                         | `/nosotros/local-cascos-pasillo`.                                                                                                              |
| `IMG_1557.HEIC`  | **Fachada del local** (salen personas)    | **No se publica** hasta que el negocio confirme el permiso de las personas. Ojo: la fachada es esta foto, no la IMG_1552 como decía el pedido. |
| `IMG_1558.HEIC`  | Salen personas                            | **No se publica** hasta que haya permiso.                                                                                                      |

IMG_1552 e IMG_1557 traían la ubicación GPS en el EXIF; los WebP publicados no tienen metadatos (verificado).

### Textos aprobados el 5 de diciembre de 2026

| Dónde                                 | Texto                                                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `alt` de `local-mostrador`            | «Interior de Motorepuestos Canos: asientos de moto en la pared, estantes con repuestos y llantas, y el mostrador de atención.» |
| `alt` de `local-cascos-entrada`       | «Exhibidor de cascos junto a la entrada del local, bajo las luces hexagonales del techo.»                                      |
| `alt` de `local-cascos-exhibidor`     | «Estantería metálica con cascos de muchos colores, modelos y tallas.»                                                          |
| `alt` de `local-cascos-pasillo`       | «Pasillo del local con exhibidores de cascos a ambos lados.»                                                                   |
| Nombre de la galería (lectores)       | «Fotos del local»                                                                                                              |
| Nombre del mapa incrustado (lectores) | «Mapa con la ubicación de Motorepuestos Canos»                                                                                 |
