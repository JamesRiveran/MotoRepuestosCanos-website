# Auditoría visual del sitio público — Motorepuestos Canos

23-dic-2026 · Solo diagnóstico y propuesta: **no se ha programado nada**.

- **Qué se revisó:** inicio (carrusel, «Recién agregados», beneficios), catálogo, ficha, carrito (con productos y vacío), Nosotros, Contacto, encabezado, pie, lupa, menú del celular, filtros del celular y 404.
- **Cómo se capturó:** build local de `master` (`a1eaeae`), Chromium, escritorio 1440 × 900 y Pixel 7, claro y oscuro, con movimiento reducido para que las capturas salgan estables.
- **Capturas:** 80, en `test-results/auditoria-visual/capturas/` (fuera de Git; los enlaces funcionan en esta PC). Cada vista tiene la página completa y su primer pantallazo (`-arriba`).
- **Referencias:** `docs/referencia-diseno/rediseno-2026-12/` y la ficha y el catálogo ya publicados.
- **Herramientas:** `ui-ux-pro-max` y `frontend-design`, subordinadas a CLAUDE.md.

**Aprobada por el usuario el 23-dic** (requerimientos v2.25), con el orden AV1 → AV4 y sin dependencias nuevas: el deslizamiento del carrusel con `scroll-snap` y las entradas al hacer scroll con CSS nativo. Decisiones:

1. **Carrusel:** fotos de sección ya publicadas. Slide 1: Equipo del motociclista (la chaqueta frente al rótulo); slide 2: Cascos; slide 3: Motor (el pistón con la calcomanía). La del slide 1 es el LCP: tamaño justo, `fetchpriority` y `preload` si conviene.
   **AV2 (24-dic):** para que el slide 2 sea el de cascos con su foto, el slide «Cascos» pasa a segundo y el de WhatsApp (con la foto del motor) a tercero; los textos no cambian.
2. **Contacto del inicio:** la foto principal de Nosotros (el interior con el mostrador; el usuario aclaró el 24-dic que no es la fachada). Una foto del frente del local sin personas reconocibles queda en `docs/CONTENIDO_PENDIENTE.md`.
3. **Se quitan las etiquetas en mayúsculas** donde no informan: CATÁLOGO, NOVEDADES, CÓMO FUNCIONA, CONTACTO, NOSOTROS y CARRITO DE COTIZACIÓN.
4. **Secciones del catálogo en el menú del celular.**
5. **Rol `--shadow-card` y la diagonal como firma**, en los dos temas.

**AV3 (24-dic):** catálogo con «Filtros» y «Ordenar» en un renglón en el celular y banda del título compacta; filas de categorías hundidas; brillo de la ficha en claro a 0,06; resumen del carrito en claro (superficie, `--shadow-card`, filo rojo) y filas con foto más grande, nombre condensado y el selector con filo dorado; lupa centrada a 880 px; «Preguntar por WhatsApp» del catálogo vacío con la voz de los botones. Pedidos del usuario del 24-dic: foto del carrusel centrada en pantallas angostas y ningún skeleton sin fin (límite de 10 s por pedido). La ficha del celular ya mostraba el precio en el primer pantallazo desde AV1. Quedan para AV4: la diagonal en las bandas de encabezado (catálogo, carrito, Nosotros), el carrito vacío y el hueco de la ficha en el escritorio.

**AV4 (24-dic):** la diagonal en las bandas del catálogo, el carrito, Nosotros y la 404, y arriba del pie; Nosotros con el lema en el color del texto, columna de lectura y galería asimétrica; Contacto con tarjetas de la misma altura, redes en un renglón y el mapa a toda la altura; menú del celular con las secciones y el trazo rojo en el activo; pie alineado y sin el título «Secciones» si no llegaron (pedido del usuario del 24-dic); 404 con el «404» como textura y el botón primario; carrito vacío sin la caja punteada. Quedan sin hacer, de prioridad baja: los íconos de redes del pie en plateado (un degradado SVG más, que habría que montar después de la carga y medir) y la foto de Nosotros a lo ancho con velo (cambia el LCP de la página: se dejó en dos columnas). El hueco de la ficha en el escritorio tampoco cambió (no hay descripción en la mayoría de los productos y no se agrega alcance).

**Prioridad:** **alta** = se nota en el primer pantallazo o hace ver el sitio sin terminar; **media** = rompe la coherencia entre páginas; **baja** = pulido.

---

## 1. Diagnóstico general

La ficha y el catálogo, que ya pasaron por el rediseño, sí tienen el nivel que pides: título condensado fuerte, precio grande, recuadro de la foto con el filo dorado y acciones claras. El resto del sitio quedó en dos registros distintos:

1. **Partes con aire de plantilla.**
   - El carrusel no tiene foto: los tres slides tienen `image: null` y muestran un anillo rojo punteado.
   - La franja de beneficios son cuatro íconos grises con texto pequeño.
   - Hay una etiqueta en mayúsculas espaciadas sobre cada título (CATÁLOGO, NOVEDADES, CÓMO FUNCIONA, CONTACTO, NOSOTROS).
   - El bloque de contacto del inicio tiene un recuadro punteado enorme donde iría el mapa.
2. **Páginas planas en claro.**
   - Las tarjetas no tienen borde ni sombra, y las bandas de encabezado de página son de un solo tono.
   - El pie es un bloque gris `#D9E0DF` sin jerarquía.
   - En oscuro, el negro y el Liquorice ya dan profundidad. En claro falta esa capa intermedia, y por eso el claro se ve «de segunda».

No falta un estilo nuevo. Falta **extender a todo el sitio el lenguaje que ya tienen la ficha y el catálogo** y darle al claro su propia escala de superficies.

## 2. Dirección propuesta (sistema)

Todo con los tokens existentes o con roles nuevos definidos en los dos temas, con contraste ≥ 4,5:1 y sin colores nuevos.

**Paleta en uso, sin cambios:**

| Uso               | Valor                                                 |
| ----------------- | ----------------------------------------------------- |
| Acción            | Rojo Canos `#D61118`                                  |
| Fondo oscuro      | `#040302`                                             |
| Secciones oscuras | Liquorice                                             |
| Claro             | `#FDFDFD` / `#EEF2F1` / `#D9E0DF`                     |
| Acero             | `#3A4240` / `#56615C`                                 |
| Acento            | Dorado `#D4AF61` / bronce `#8A6A1F`, solo como acento |

**Tipografía:**

- Barlow Semi Condensed para títulos, precios y botones; Barlow para el texto.
- Una sola escala, `--text-display`, `--text-price` y los tamaños actuales, aplicada igual en todas las páginas.

**Principios:**

1. **Una sola firma: la diagonal de taller.**
   - Es un corte en diagonal (~12°) en el borde inferior de las bandas oscuras: carrusel, encabezado de página de Nosotros, carrito y 404.
   - Lo acompaña un trazo rojo corto, como el que ya tiene la sección sin foto del mosaico.
   - Se usa en pocos lugares y siempre igual. Es el elemento memorable; todo lo demás queda sobrio.
   - Va en CSS (`clip-path` o un pseudo-elemento) y se dibuja desde el primer cuadro sin costo de raster: es un polígono, no un degradado ni un filtro.
2. **Acero en el tema claro: tres alturas de superficie.**
   - El fondo de la página sigue en `--bg-page`.
   - Las tarjetas y los paneles van en `--bg-page` con borde `--border-default` de 1 px y una sombra corta de 1–2 px. Sería un rol nuevo, `--shadow-card`: en claro, sombra corta; en oscuro, `none` o el borde.
   - Las bandas de sección van en `--bg-surface`.
   - Lo hundido (campos, filas de filtro) va en `--bg-filter-row` con `--shadow-inset-row`, como ya hace el catálogo.
   - Nada de sombras difusas: ya bajaron Lighthouse antes.
3. **Ritmo vertical fijo.**
   - Cada sección del sitio público usa el mismo espaciado: `--space-16` arriba y abajo en escritorio, `--space-10` en el celular.
   - Título de sección a contenido: `--space-6`.
   - Hoy varía de página en página; se ve, por ejemplo, entre «Explora por sección» y «Recién agregados».
4. **Botones con una sola voz.**
   - Hoy conviven botones en mayúsculas condensadas (VER PRODUCTOS, AGREGAR AL CARRITO) con botones en minúscula y otro peso («Consultar disponibilidad», «Seguir explorando», «Explorar productos», «Cambiar a modo oscuro») y un enlace suelto («Ir a productos»).
   - Propuesta: todos con la misma familia, peso y mayúsculas de la píldora del rediseño. Es solo estilo; el texto no cambia.
5. **Fotos protagonistas.** Donde hay foto, que mande: carrusel, mosaicos, Nosotros. Donde no hay, la superficie con el trazo rojo, nunca un ícono gris centrado.
6. **Movimiento: un momento, no muchos.**
   - Conservar lo aprobado: la transición a la ficha, `scale` al presionar y el pulso del carrito.
   - No propongo animaciones de entrada al hacer scroll en cada sección: es justo lo que hace ver un sitio como plantilla.
   - Como mucho, una entrada escalonada de las tarjetas de «Recién agregados» la primera vez que aparecen, con CSS nativo (ver la sección 6).
7. **El dorado se limita a la ficha**: el filo de la foto y el selector de cantidad. Fuera de ahí no se usa, para que siga siendo un acento.

---

## 3. Piezas de todo el sitio

### Encabezado y franja superior

| Qué no cumple                                                                                                                                                              | Propuesta                                                                                                                                                                                                                                                                                   | Prioridad |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| La franja de «Volver» ocupa un renglón entero debajo del encabezado en cada página, también en el primer pantallazo del celular (~120 px), y compite con las migas de pan. | Al cargar, el botón va dentro de la banda del encabezado de página, a la izquierda de las migas, en el mismo renglón. La franja fija aparece solo al bajar, como ya hace. En el celular, con el botón visible, las migas se reducen a su último nivel. El comportamiento (RF-52) no cambia. | **Alta**  |
| En claro, el encabezado `#FDFDFD` sobre la página `#FDFDFD` se separa solo con una línea muy tenue.                                                                        | Borde inferior `--border-default` y, al bajar, la sombra corta `--shadow-card`.                                                                                                                                                                                                             | Media     |
| La franja superior en claro (`#D9E0DF`) se ve gris apagada junto al encabezado blanco.                                                                                     | Mantener el tono y subir el texto a `--text-secondary` (acero `#56615C`); revisar el separador entre dirección y horario.                                                                                                                                                                   | Baja      |

### Pie de página

| Qué no cumple                                                                                                                                                                       | Propuesta                                                                                                                                                                                                                                | Prioridad |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Bloque alto y plano. La columna del logo deja un hueco grande a la izquierda y las cuatro columnas no se alinean arriba. El horario se repite con el bloque de contacto del inicio. | Alinear las columnas a una sola línea base y darle al logo su columna estrecha. Agregar la diagonal en el borde superior, como cierre de la firma. En claro, `--bg-chrome-strong` o `--bg-surface` con borde superior `--border-strong`. | Media     |
| Los íconos de redes en círculos con borde se ven genéricos.                                                                                                                         | Usar el plateado de la franja superior (v2.18), sin destello, solo el metal.                                                                                                                                                             | Baja      |

### Botones

| Qué no cumple                                                 | Propuesta                                                                                                                                                                                  | Prioridad |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| Dos estilos de botón y un enlace suelto (ver el principio 4). | Unificar en la píldora del rediseño: primaria roja, secundaria con borde y la de WhatsApp con su ícono. En el menú del celular, «WhatsApp 8565-5646» lleva el ícono como en el encabezado. | **Alta**  |

### Etiquetas sobre los títulos

| Qué no cumple                                                                                                                                                                                  | Propuesta                                                                                                                                                                                                                                                  | Prioridad |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Etiquetas en mayúsculas espaciadas sobre casi todos los títulos (CATÁLOGO, NOVEDADES, CÓMO FUNCIONA, CONTACTO, NOSOTROS, CARRITO DE COTIZACIÓN). Repetidas en todo el sitio dejan de informar. | Dejarlas solo donde dan contexto real: la sección del producto en la ficha (con su línea dorada) y el slide del carrusel. En el resto, el título solo con el trazo rojo corto. **Quitar estos textos necesita tu aprobación** (son textos de la interfaz). | Media     |

---

## 4. Página por página

### 4.1 Inicio

| Qué no cumple                                                                                                                                                                                                   | Propuesta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Prioridad |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| **Carrusel sin foto.** Los tres slides muestran el anillo rojo punteado. En el celular, todo el primer pantallazo es texto y botones, sin una sola moto ni repuesto.                                            | Cada slide con una foto real a la derecha (escritorio) o de fondo con velo (celular), con el mismo tratamiento que los mosaicos: velo solo detrás del texto y contraste medido en el peor píxel. **Contenido:** mientras llegan fotos propias del negocio, propongo reusar fotos ya aprobadas (las de sección: Cascos para el slide «Cascos», Motor o Chasis para el primero). Elegirlas es tu decisión. **Riesgo para Lighthouse:** el LCP pasaría a ser la foto del primer slide, que debe ir con `fetchpriority="high"`, `preload` y tamaños WebP como la de Nosotros, y medirse 10 + 10 contra `master`. | **Alta**  |
| Botones del carrusel en el celular: ocupan casi todo el ancho, uno encima del otro, y alargan el slide.                                                                                                         | En el celular, la primaria a lo ancho y WhatsApp como botón secundario más bajo, o los dos en un renglón si caben.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Media     |
| **Franja de beneficios**: íconos grises en cuadros, texto pequeño y subtítulos que se cortan en 3 renglones en el celular. Se ve como plantilla.                                                                | Cuatro piezas sin cuadro: ícono de línea en rojo o acero, título condensado y una línea de texto, separadas por filetes verticales finos (como las «Talla · Color» de la ficha). En el celular, 2 × 2 con el texto en un renglón o un desplazamiento horizontal. Sin textos nuevos.                                                                                                                                                                                                                                                                                                                          | **Alta**  |
| Mosaico de secciones: bien resuelto. Pendiente la foto de «Otros repuestos» (ya anotado).                                                                                                                       | Sin cambios de diseño.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | —         |
| «Recién agregados»: en claro, las tarjetas no tienen borde y la foto flota sobre el blanco.                                                                                                                     | Tarjeta con `--border-default` y `--shadow-card` en claro, igual que en el catálogo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Media     |
| «Cotiza en tres pasos»: es una secuencia real, así que los números 01–03 se justifican, pero las tres cajas blancas sobre la banda gris son el kit de tarjetas genérico.                                        | Quitar las cajas: tres columnas con el número grande en rojo, unidas por una línea horizontal con la diagonal en los extremos (una pista de pasos). Más taller, menos plantilla.                                                                                                                                                                                                                                                                                                                                                                                                                             | Media     |
| **Contacto del inicio**: el recuadro punteado del mapa ocupa media pantalla vacía. La columna izquierda queda desigual, con un hueco bajo «Teléfono», y la tarjeta roja de WhatsApp pesa más que todo lo demás. | Sin mapa en el inicio, el bloque pasa a dos columnas equilibradas: datos (WhatsApp destacado, teléfono, dirección, horario) y una foto del local (la principal de Nosotros, ya publicada) con «Cómo llegar» encima. Nada de recuadros punteados.                                                                                                                                                                                                                                                                                                                                                             | **Alta**  |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><a href="../test-results/auditoria-visual/capturas/inicio-escritorio-claro.png"><img src="../test-results/auditoria-visual/capturas/inicio-escritorio-claro.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/inicio-escritorio-oscuro.png"><img src="../test-results/auditoria-visual/capturas/inicio-escritorio-oscuro.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/inicio-movil-claro-arriba.png"><img src="../test-results/auditoria-visual/capturas/inicio-movil-claro-arriba.png" width="180"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/inicio-movil-oscuro-arriba.png"><img src="../test-results/auditoria-visual/capturas/inicio-movil-oscuro-arriba.png" width="180"></a></td>
</tr></table>

Páginas completas del celular: [claro](../test-results/auditoria-visual/capturas/inicio-movil-claro.png) · [oscuro](../test-results/auditoria-visual/capturas/inicio-movil-oscuro.png).

### 4.2 Catálogo

| Qué no cumple                                                                                                                                                   | Propuesta                                                                                                                                                                                                                                     | Prioridad |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| **Celular: el primer producto aparece en la mitad inferior de la pantalla** (Volver, banda del título, buscador, «Filtros» y «Ordenar» en renglones separados). | «Filtros» y «Ordenar» en un mismo renglón, mitad y mitad. Banda del título más baja (título y conteo en un bloque compacto). Volver dentro de la banda (ver la sección 3). El primer renglón de tarjetas debe asomar en el primer pantallazo. | **Alta**  |
| La lista de categorías: cada opción es una caja con borde y se ve pesada, más que en la referencia (02), donde son filas hundidas.                              | Filas con `--bg-filter-row` y `--shadow-inset-row`, sin borde, como en la referencia. La activa sigue roja. En claro, la fila hundida es la profundidad que hoy falta.                                                                        | Media     |
| Banda de encabezado de página en claro, `#EEF2F1` plana.                                                                                                        | La firma: diagonal en el borde inferior y el conteo en acero. Igual en carrito y Nosotros, para que las páginas internas compartan cabecera.                                                                                                  | Media     |
| Nombres de producto con mayúsculas mezcladas («Casco LS2…» frente a «CASCO NINO…»). Vienen así del inventario.                                                  | No forzarlo con CSS (pondría todo en mayúsculas y cambia la lectura). Queda como está; lo arregla el administrador al editar el nombre.                                                                                                       | Baja      |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><a href="../test-results/auditoria-visual/capturas/catalogo-escritorio-claro.png"><img src="../test-results/auditoria-visual/capturas/catalogo-escritorio-claro-arriba.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/catalogo-escritorio-oscuro.png"><img src="../test-results/auditoria-visual/capturas/catalogo-escritorio-oscuro-arriba.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/catalogo-movil-claro.png"><img src="../test-results/auditoria-visual/capturas/catalogo-movil-claro-arriba.png" width="180"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/catalogo-movil-oscuro.png"><img src="../test-results/auditoria-visual/capturas/catalogo-movil-oscuro-arriba.png" width="180"></a></td>
</tr></table>

Con sección elegida: [escritorio claro](../test-results/auditoria-visual/capturas/catalogo-seccion-escritorio-claro.png) · [escritorio oscuro](../test-results/auditoria-visual/capturas/catalogo-seccion-escritorio-oscuro.png) · [celular claro](../test-results/auditoria-visual/capturas/catalogo-seccion-movil-claro.png) · [celular oscuro](../test-results/auditoria-visual/capturas/catalogo-seccion-movil-oscuro.png).

**Filtros del celular**

| Qué no cumple                                     | Propuesta                              | Prioridad |
| ------------------------------------------------- | -------------------------------------- | --------- |
| Las mismas cajas con borde, en claro muy blancas. | Filas hundidas, como en el escritorio. | Media     |

<table>
<tr><th>Claro</th><th>Oscuro</th></tr>
<tr>
<td><img src="../test-results/auditoria-visual/capturas/filtros-movil-movil-claro.png" width="180"></td>
<td><img src="../test-results/auditoria-visual/capturas/filtros-movil-movil-oscuro.png" width="180"></td>
</tr></table>

### 4.3 Ficha

| Qué no cumple                                                                                                                                | Propuesta                                                                                                                                                                         | Prioridad |
| -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| **Celular: el precio y «Agregar al carrito» quedan debajo del primer pantallazo** (Volver, migas y foto a lo ancho ocupan toda la pantalla). | Volver dentro de la banda y las migas reducidas a un nivel (sección 3). Con eso el nombre y el precio asoman. La foto no se achica.                                               | **Alta**  |
| En claro, el brillo rojo de la esquina (`--page-glow`) se ve como una mancha rosada, no como luz. En oscuro funciona.                        | En claro, bajarle la intensidad o cambiarlo por la diagonal de la firma en la esquina, en `--bg-surface`. En oscuro, igual que hoy.                                               | Media     |
| Escritorio: debajo de las acciones queda un hueco grande hasta el pie.                                                                       | Llevar ahí la descripción (cuando la hay) y los datos técnicos (Talla, Color) como una tabla con filetes de acero. **No propongo «productos relacionados»**: sería alcance nuevo. | Baja      |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><a href="../test-results/auditoria-visual/capturas/ficha-escritorio-claro.png"><img src="../test-results/auditoria-visual/capturas/ficha-escritorio-claro-arriba.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/ficha-escritorio-oscuro.png"><img src="../test-results/auditoria-visual/capturas/ficha-escritorio-oscuro-arriba.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/ficha-movil-claro.png"><img src="../test-results/auditoria-visual/capturas/ficha-movil-claro-arriba.png" width="180"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/ficha-movil-oscuro.png"><img src="../test-results/auditoria-visual/capturas/ficha-movil-oscuro-arriba.png" width="180"></a></td>
</tr></table>

### 4.4 Carrito

| Qué no cumple                                                                                                                                                       | Propuesta                                                                                                                                                     | Prioridad                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| En claro, el resumen es un bloque negro macizo: pesa más que la lista y rompe el claro.                                                                             | En claro, panel `--bg-surface` con borde y `--shadow-card`, el total en `--text-price` y el filo rojo arriba. El negro solo en oscuro, como ahora.            | **Alta**                         |
| Las filas del carrito: foto pequeña (96 px), nombre en dos pesos según el producto y un selector de cantidad distinto al de la ficha (gris en vez del filo dorado). | Foto en el recuadro claro con `--filter-product-photo`, nombre condensado como en la tarjeta, el mismo selector que la ficha y el subtotal en `--text-price`. | Media                            |
| Botones «Consultar disponibilidad» y «Seguir explorando» en otro estilo.                                                                                            | Los de la píldora del rediseño (sección 3).                                                                                                                   | **Alta** (va con la unificación) |
| Carrito vacío: caja punteada con un ícono gris centrado. Correcto pero genérico.                                                                                    | Sin caja punteada: banda con la diagonal, el ícono del carrito en rojo y el botón primario. Textos iguales.                                                   | Baja                             |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><a href="../test-results/auditoria-visual/capturas/carrito-escritorio-claro.png"><img src="../test-results/auditoria-visual/capturas/carrito-escritorio-claro-arriba.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/carrito-escritorio-oscuro.png"><img src="../test-results/auditoria-visual/capturas/carrito-escritorio-oscuro-arriba.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/carrito-movil-claro.png"><img src="../test-results/auditoria-visual/capturas/carrito-movil-claro-arriba.png" width="180"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/carrito-movil-oscuro.png"><img src="../test-results/auditoria-visual/capturas/carrito-movil-oscuro-arriba.png" width="180"></a></td>
</tr></table>

Carrito vacío: [escritorio claro](../test-results/auditoria-visual/capturas/carrito-vacio-escritorio-claro.png) · [escritorio oscuro](../test-results/auditoria-visual/capturas/carrito-vacio-escritorio-oscuro.png) · [celular claro](../test-results/auditoria-visual/capturas/carrito-vacio-movil-claro.png) · [celular oscuro](../test-results/auditoria-visual/capturas/carrito-vacio-movil-oscuro.png).

### 4.5 Nosotros

| Qué no cumple                                                                                                                                                               | Propuesta                                                                                                                                                                                                                                                                                                                                                                                              | Prioridad |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| Banda negra delgada con «Quiénes somos» y debajo un texto corto junto a la foto. A la izquierda queda un hueco grande bajo los botones. Se ve como una página de plantilla. | La foto principal (el mostrador) como protagonista: arriba, a lo ancho, con velo solo detrás del título, como los mosaicos. El texto y los botones debajo, en una columna de lectura (~65 caracteres). La galería en una grilla asimétrica (una grande y dos pequeñas) en vez de tres iguales. **Cuidado con el LCP:** la foto principal ya es prioritaria y sin fundido; al agrandarla hay que medir. | **Alta**  |
| El subtítulo «Repuestos y accesorios para tu moto» en bronce o rojo oscuro compite con el título.                                                                           | El subtítulo en `--text-primary` condensado, con el trazo rojo; el color de enlace solo para enlaces.                                                                                                                                                                                                                                                                                                  | Baja      |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><a href="../test-results/auditoria-visual/capturas/nosotros-escritorio-claro.png"><img src="../test-results/auditoria-visual/capturas/nosotros-escritorio-claro.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/nosotros-escritorio-oscuro.png"><img src="../test-results/auditoria-visual/capturas/nosotros-escritorio-oscuro.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/nosotros-movil-claro.png"><img src="../test-results/auditoria-visual/capturas/nosotros-movil-claro-arriba.png" width="180"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/nosotros-movil-oscuro.png"><img src="../test-results/auditoria-visual/capturas/nosotros-movil-oscuro-arriba.png" width="180"></a></td>
</tr></table>

### 4.6 Contacto

| Qué no cumple                                                                                                                                       | Propuesta                                                                                                                                                                                                                                   | Prioridad |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Tarjetas de distinta altura que dejan huecos (bajo «Teléfono» y bajo «Horario»). El recuadro del mapa tiene una zona vacía debajo de «Cómo llegar». | Grilla de datos 2 × 2 con alturas iguales: WhatsApp, teléfono, dirección y horario. Las redes como un renglón al pie de la grilla. El mapa a toda la altura de la grilla, con la dirección y «Cómo llegar» superpuestos abajo en una barra. | Media     |
| La tarjeta roja maciza de WhatsApp grita más que el botón principal del sitio.                                                                      | La tarjeta en la superficie, con el filo rojo a la izquierda, el número en rojo grande y el botón de WhatsApp. Sigue siendo lo primero que se ve, con menos peso.                                                                           | Media     |
| En oscuro, el mapa de Google es claro y deslumbra.                                                                                                  | Se acepta: no se puede tematizar sin clave de API, y un filtro CSS invertido distorsiona los colores del mapa. A lo sumo, el mismo borde y radio que la foto.                                                                               | Baja      |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><a href="../test-results/auditoria-visual/capturas/contacto-escritorio-claro.png"><img src="../test-results/auditoria-visual/capturas/contacto-escritorio-claro.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/contacto-escritorio-oscuro.png"><img src="../test-results/auditoria-visual/capturas/contacto-escritorio-oscuro.png" width="300"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/contacto-movil-claro.png"><img src="../test-results/auditoria-visual/capturas/contacto-movil-claro-arriba.png" width="180"></a></td>
<td><a href="../test-results/auditoria-visual/capturas/contacto-movil-oscuro.png"><img src="../test-results/auditoria-visual/capturas/contacto-movil-oscuro-arriba.png" width="180"></a></td>
</tr></table>

### 4.7 Lupa

| Qué no cumple                                                                                                      | Propuesta                                                                                                                                                   | Prioridad |
| ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| En escritorio, la hoja ocupa todo el ancho, con resultados de lado a lado (el precio queda a 1.300 px del nombre). | Contenido centrado a ~880 px dentro de la hoja; resultados con la foto en el recuadro claro, nombre condensado y precio en `--text-price` cerca del nombre. | Media     |
| «Ver los 68 productos» es un botón oscuro sobre oscuro, poco visible.                                              | Botón secundario de la píldora con borde, o primario si es la acción principal de la hoja.                                                                  | Media     |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><img src="../test-results/auditoria-visual/capturas/lupa-escritorio-claro.png" width="300"></td>
<td><img src="../test-results/auditoria-visual/capturas/lupa-escritorio-oscuro.png" width="300"></td>
<td><img src="../test-results/auditoria-visual/capturas/lupa-movil-claro.png" width="180"></td>
<td><img src="../test-results/auditoria-visual/capturas/lupa-movil-oscuro.png" width="180"></td>
</tr></table>

### 4.8 Menú del celular

| Qué no cumple                                                                                                               | Propuesta                                                                                                                                                                                                                                                                                                              | Prioridad |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Cuatro enlaces grandes y luego más de media pantalla vacía. El botón de WhatsApp va sin ícono y el del tema en otro estilo. | Enlaces con el trazo rojo en el activo (en vez de solo texto rojo). WhatsApp con su ícono y el tema como botón secundario de la píldora. **Opcional, necesita tu aprobación por ser contenido nuevo en el menú:** las 8 secciones del catálogo como lista compacta debajo de «Productos» (los mismos nombres del pie). | Media     |

<table>
<tr><th>Claro</th><th>Oscuro</th></tr>
<tr>
<td><img src="../test-results/auditoria-visual/capturas/menu-movil-movil-claro.png" width="180"></td>
<td><img src="../test-results/auditoria-visual/capturas/menu-movil-movil-oscuro.png" width="180"></td>
</tr></table>

### 4.9 Página 404

| Qué no cumple                                                                                   | Propuesta                                                                                                                                                                                                                | Prioridad |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| Ícono gris, título y un enlace subrayado «Ir a productos». Es la pieza menos cuidada del sitio. | Banda con la diagonal, un «404» grande en Barlow condensada (acero en claro, Liquorice claro en oscuro, como textura y no como texto principal), el título y el texto aprobados, y «Ir a productos» como botón primario. | Baja      |

<table>
<tr><th>Escritorio claro</th><th>Escritorio oscuro</th><th>Celular claro</th><th>Celular oscuro</th></tr>
<tr>
<td><img src="../test-results/auditoria-visual/capturas/404-escritorio-claro-arriba.png" width="300"></td>
<td><img src="../test-results/auditoria-visual/capturas/404-escritorio-oscuro-arriba.png" width="300"></td>
<td><img src="../test-results/auditoria-visual/capturas/404-movil-claro-arriba.png" width="180"></td>
<td><img src="../test-results/auditoria-visual/capturas/404-movil-oscuro-arriba.png" width="180"></td>
</tr></table>

---

## 5. Lo que necesita tu aprobación aparte (además de la auditoría)

1. **Fotos del carrusel:** reusar las fotos de sección ya publicadas mientras llegan las propias, y cuáles en cada slide.
2. **Foto del local en el contacto del inicio:** reusar la principal de Nosotros.
3. **Quitar las etiquetas en mayúsculas** de los títulos donde no informan (CATÁLOGO, NOVEDADES, CÓMO FUNCIONA, CONTACTO, NOSOTROS, CARRITO DE COTIZACIÓN).
4. **Secciones en el menú del celular** (opcional).
5. **Rol nuevo `--shadow-card`** (sombra corta en claro, `none` en oscuro) y **la diagonal como firma**: se definen en `tokens.css` en los dos temas.

No se agrega ni se reescribe ningún texto para el cliente. Nada muestra stock y todo sigue tuteando.

## 6. Librerías

**Recomendación: ninguna dependencia nueva.** Lo que ganaría con una librería se resuelve con CSS nativo, sin peso:

| Mejora                                  | Opción nativa (0 KB)                                                                                                                                        | Librería posible                        | Peso aprox. (gzip)            | ¿Diferida?                                                                     | Efecto en Lighthouse                                                       |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Entrada de las tarjetas al hacer scroll | `animation-timeline: view()` dentro de `prefers-reduced-motion: no-preference`. Chrome y Safari 26 la tienen; en Firefox, sin animación (no se rompe nada). | Motion (`motion/react`)                 | ~15–35 KB según lo que se use | Se podría diferir, pero la entrada del primer pantallazo la necesita al cargar | Riesgo real en el inicio (ya bimodal); no la recomiendo                    |
| Carrusel que se desliza con el dedo     | `scroll-snap` en el contenedor actual, manteniendo play/pausa y flechas                                                                                     | Embla Carousel (`embla-carousel-react`) | ~7–8 KB                       | No (el carrusel está en el primer pantallazo)                                  | Bajo si no se pinta nada extra, pero suma JS al paquete inicial del inicio |

Los pesos son aproximados. Si alguna vez quieres una de las dos librerías, primero la mido con `npm run build` y Lighthouse 10 + 10 en los dos temas, y te la propongo con los números.

## 7. Orden sugerido de trabajo (si apruebas)

Cada fase en su rama, con verificación encadenada con `&&`, capturas antes y después, axe en los dos temas, E2E de lo que cambia y **Lighthouse móvil local contra `master` en claro y oscuro** (10 corridas alternadas, ninguna mediana baja).

| Fase                                          | Contenido                                                                                                                                                                          | Prioridades               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| **AV1 — Base del sistema**                    | `--shadow-card`, superficies del claro, ritmo vertical, botones unificados, Volver dentro de la banda. Toca todas las páginas a la vez.                                            | Altas transversales       |
| **AV2 — Inicio**                              | Carrusel con foto (requiere tu elección de fotos), beneficios, contacto del inicio, «Cómo funciona», tarjetas. Es la fase con más riesgo para Lighthouse, por el LCP del carrusel. | Altas y medias del inicio |
| **AV3 — Catálogo, ficha, carrito y lupa**     | Filtros y orden en un renglón en el celular, filas hundidas, resumen del carrito en claro, brillo de la ficha en claro, lupa centrada.                                             | Altas y medias            |
| **AV4 — Nosotros, Contacto, menú, pie y 404** | La firma diagonal en las cabeceras internas y el pulido.                                                                                                                           | Medias y bajas            |

`e2e-skeleton-fuentes` (prueba y bitácora) entra con la primera de estas ramas, como pediste.
