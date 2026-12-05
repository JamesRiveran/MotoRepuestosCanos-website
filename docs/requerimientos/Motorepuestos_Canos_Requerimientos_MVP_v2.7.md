# Motorepuestos Canos — Definición de producto y requerimientos del MVP

| Información | Detalle |
|---|---|
| Proyecto | Plataforma web Motorepuestos Canos |
| Versión | 2.7 — MVP (decisiones del negocio v1.5 + sitio corporativo, diseño e implementación) |
| Fecha | 4 de diciembre de 2026 |
| Elaborado desde | Product Owner |
| Destinatario | Líder técnico y equipo de desarrollo |
| Prioridad | Alta — necesidad inmediata del negocio |
| Estado | Base de datos alineada con v1.5 · diseño en Figma · listo para iniciar el frontend |

### Historial de cambios

| Versión | Cambios |
|---|---|
| 1.1 | Propuesta inicial para refinamiento técnico. |
| 1.2 | Se incorporan las decisiones del negocio: número de WhatsApp, moneda e impuestos, persistencia del carrito, revalidación previa a WhatsApp, inventario básico, login administrativo con rol y cuentas por invitación, categorías iniciales por carga única, identidad visual (paleta de colores) y alcance de la fase 2. |
| 1.3 | Análisis del inventario real (14.629 artículos): los productos con stock 0 no se publican, la imagen pasa a ser opcional en la carga inicial (se sube desde el mantenimiento), el precio se calcula como precio sin IVA × 1,13 y la importación masiva entra al alcance. |
| 1.4 | Base de datos montada en Supabase (proyecto `uqcqafnyiguwrgykbqxx`): esquema, categorías, 20 productos de muestra, bucket de imágenes, búsqueda sin tildes y administradores autorizados por correo con asignación automática del rol. Registro público deshabilitado; las invitaciones se envían cuando el frontend esté listo. |
| 1.5 (PO) | Se incorporan las decisiones del negocio para el punto 15.2 y nuevos requerimientos: descripciones administradas por el administrador, tratamiento de SKU y existencias, números de contacto, identidad visual, estructura principal de categorías, filtros de cascos, control manual de visibilidad y carga de imágenes desde dispositivos o portapapeles. |
| 1.6 | Sitio corporativo: búsqueda desde el encabezado, filtros del catálogo, encabezado, página de inicio y pie de página (sección 5.6). |
| 1.7 | Prototipo navegable en Figma con 38 pantallas y guía de revisión para el PO (sección 19). |
| 1.8 | Se adopta este documento del PO (v1.5) como base y se integran las versiones 1.6 y 1.7, renumeradas como RF-46 a RF-50 para no chocar con los RF-38 a RF-45 del PO. Base de datos alineada con las nuevas reglas (sección 20). Se agregan observaciones al documento para confirmar con el PO (sección 21). |
| 1.9 | Respuestas del PO a las observaciones: la revalidación exige stock distinto de cero; importación masiva por script, contacto, redes, ubicación y Quiénes somos entran en la fase 1; Equipo del motociclista, Accesorios, Herramientas y Otros repuestos forman parte del catálogo; existe una sola sucursal (se eliminan las referencias a dos sucursales); el inventario se carga sin depender de conocer si cada artículo es exonerado. |
| 2.0 | **Visibilidad controlada solo por el administrador:** las existencias (positivas, cero o negativas) ya no ocultan productos. Un producto se publica si su interruptor de visibilidad está activo. Con stock cero o negativo se muestra una advertencia informativa. La carga inicial del inventario entra con todos los productos ocultos y el administrador los publica poco a poco. |
| 2.1 | Los filtros de talla y color son **exclusivos de Cascos**. En Equipo del motociclista la talla y el color solo se aprovechan si el administrador los registra como etiquetas, para encontrarlos con el buscador. |
| 2.2 | Sección 20 al día con la implementación del catálogo: filtro por marca o modelo (etiquetas) en `search_products` y etiquetas frecuentes en `catalog_facets` para los filtros y las sugerencias de la lupa (RF-46, RF-47). Sin cambios de alcance. |
| 2.3 | Decisiones de la fase 3 (carrito): la cantidad por producto en el carrito llega hasta 999 (RN-06); los productos visibles con advertencia de stock (cero o negativo) también se pueden agregar al carrito, con su advertencia, y la disponibilidad la confirma el vendedor (RF-11, RF-33). Se aprueban los textos del prototipo para la ficha y el carrito. |
| 2.4 | **El stock no se muestra al cliente de ninguna forma** (decisión del cliente): sea positivo, cero o negativo, todos los productos se muestran igual, sin advertencias, insignias ni textos de disponibilidad. La visibilidad sigue dependiendo solo del interruptor del administrador y la disponibilidad real siempre se confirma por WhatsApp. La revalidación previa a WhatsApp solo revisa visibilidad y precio. El administrador sigue viendo el stock real. Cambian RF-11, RF-32, RF-33, RF-36, RN-14, RN-16, la fila Stock de la sección 6, los criterios de la sección 14 y las secciones 15, 20 y 21. |
| 2.5 | Aclaraciones de la consulta por WhatsApp (fase 4), sin cambios de alcance: la **consulta individual** también muestra el aviso de condiciones (RF-21) antes de abrir WhatsApp, con el texto «Se abrirá WhatsApp con tu consulta ya escrita; solo tienes que enviarla.», y no lee ni modifica el carrito (RF-17). El **carrito se conserva** después de abrir WhatsApp, porque el sistema no puede saber si el cliente envió el mensaje (RF-15, sección 5.3). Cambian RF-17, RF-21, la sección 5.3, el flujo alternativo de la sección 8, la sección 15 y la sección 21 (decisión 14). |
| 2.6 | **Todos los precios publicados incluyen IVA** (aclaración del cliente): la exoneración de IVA solo afecta cómo compra el negocio a sus proveedores y no se refleja en la web ni en el cliente final. Ya no hay tarifas de IVA por artículo ni productos exonerados para el cliente: el sitio dice siempre «IVA incluido». La carga inicial calcula todos los precios como precio de venta 1 × 1,13 y deja de clasificar artículos por IVA identificable. La columna `tax_rate` queda sin uso en el sitio (su tratamiento en la base está pendiente de decisión). Cambian RN-13, la fila Precio de la sección 6, la sección 15 (moneda e impuestos; precios e IVA; puntos por confirmar), la sección 19, la sección 20 y el punto 8 de la sección 21; se agrega la decisión 15. |
| 2.6.1 | Cambio menor de implementación: se elimina la columna `tax_rate` de `products` (migración `20261205030636_quitar_tax_rate`) y `search_products` deja de devolverla; parámetros, lógica, permisos y `catalog_facets` sin cambios. Cambia la sección 20. |
| 2.7 | **Visibilidad de los productos nuevos** (decisión del cliente, 5 de diciembre de 2026). Creado a mano en el panel: el formulario muestra el interruptor de visibilidad de forma destacada, arranca apagado (oculto) y el administrador decide si queda publicado u oculto; al guardar, el mensaje dice claramente cuál de los dos quedó. Productos del Excel: en la carga inicial y en cualquier carga o actualización futura, todo producto nuevo entra oculto y solo el administrador lo publica; una actualización nunca cambia la visibilidad de los productos que ya existen. Inventario de la carga inicial: `Inventario_20261204_1250.xlsx` (14.675 artículos). **Actualizaciones del inventario:** cuando el cliente corrija los 9 SKU repetidos, el SKU es la llave para reconocer productos existentes; si un Excel trae un SKU repetido, esas filas no se actualizan y se listan en el reporte para revisión del administrador. Cambian RF-37, la fila «Estado de publicación» de la sección 6, la fila «Carga inicial» de la sección 15 y el punto 11 de la sección 21; se agrega el punto 16. |

## 1. Contexto y necesidad del negocio

Motorepuestos Canos requiere disponer de un catálogo virtual que permita a sus clientes conocer los repuestos comercializados sin necesidad de visitar físicamente el negocio o consultar individualmente cada producto por WhatsApp.

Actualmente el negocio cuenta con un sistema interno de facturación e inventario, al cual tienen acceso los vendedores. Durante el MVP ambos sistemas convivirán sin integración. **La visión a futuro es que la plataforma web se convierta en un e-commerce centralizado** que concentre el catálogo y el inventario del negocio; por ello el MVP incorpora un inventario básico administrado manualmente.

La prioridad es entregar un MVP que permita explorar el catálogo de productos publicados por el administrador, seleccionar productos o consultar un repuesto individual y contactar al negocio mediante WhatsApp para confirmar la solicitud. Asimismo, se requiere una interfaz administrativa protegida que permita mantener actualizado el catálogo y sus existencias sin intervención del equipo de desarrollo.

## 2. Objetivo del producto

Facilitar la consulta de repuestos y agilizar la atención comercial mediante un catálogo digital autoadministrable, con herramientas de búsqueda, clasificación, indicador de disponibilidad y un carrito de cotización integrado con WhatsApp.

El MVP no constituye una tienda con venta en línea: no procesa pagos, no reserva productos ni descuenta inventario. La disponibilidad mostrada es referencial y la confirma el vendedor.

## 3. Actores

| Actor | Responsabilidad |
|---|---|
| Cliente | Explorar el catálogo, seleccionar productos, definir cantidades y solicitar confirmación por WhatsApp. No inicia sesión en el MVP. |
| Administrador | Iniciar sesión con una cuenta con rol de administrador y mantener productos, precios, existencias, imágenes, categorías asignadas y etiquetas. |
| Vendedor | Recibir la solicitud por WhatsApp, consultar el sistema interno y confirmar disponibilidad al cliente. No requiere acceso propio a la plataforma. |

## 4. Alcance del MVP

- Catálogo público con los productos que el administrador marca como visibles, sin importar sus existencias: nombre, SKU, precio en colones (IVA incluido), descripción e imagen individual (o imagen genérica si aún no tiene foto). El stock no se muestra al cliente de ninguna forma; la disponibilidad se confirma por WhatsApp.
- Control administrativo individual para activar o desactivar la visibilidad de cada producto en el catálogo.
- Organización general del catálogo en tres secciones principales: Chasis, Eléctrico y Motor, con sus categorías y subcategorías.
- Categoría específica de cascos, con filtros por talla, color y tipo de casco.
- Búsqueda por nombre, SKU, descripción y etiquetas.
- Navegación por categorías, subcategorías y secciones según el tipo de repuesto.
- Asociación de un producto a múltiples categorías.
- Ordenamiento por precio, nombre y fecha de incorporación.
- Carrito de cotización con cantidades, subtotales y total, que se conserva al cerrar el navegador.
- Revalidación de los productos del carrito contra la base de datos antes de abrir WhatsApp.
- Consulta por WhatsApp desde el carrito o directamente desde un producto, sin registro ni captura de datos personales en la web.
- Redirección a WhatsApp con un mensaje prellenado para solicitar información y confirmar la solicitud.
- Panel administrativo independiente, protegido con inicio de sesión y rol de administrador, para gestionar productos, descripciones, existencias, imágenes y visibilidad en el catálogo.
- Carga de imágenes desde computadora o dispositivo móvil, y mediante copiar y pegar desde el portapapeles.
- Árbol inicial de categorías cargado una única vez mediante script.
- Importación masiva inicial de productos desde el inventario del negocio.
- Persistencia de la información del catálogo y sus imágenes.

## 5. Requerimientos funcionales

Todos los requerimientos de esta sección forman parte del alcance base del MVP, salvo los marcados como **Fase 2**. Los criterios de aceptación describen resultados esperados del producto, no tareas de implementación.

### 5.1. Catálogo y búsqueda

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-01 | Consultar catálogo | Un cliente puede visualizar los productos publicados sin iniciar sesión. |
| RF-02 | Consultar información de producto | Cada producto muestra su nombre, SKU, precio, descripción e imagen individual. Si aún no tiene foto, se muestra una imagen genérica. |
| RF-03 | Navegar por categorías | El cliente puede acceder a categorías, subcategorías o secciones organizadas por tipo de repuesto. |
| RF-04 | Clasificación múltiple | Un mismo producto puede aparecer en varias categorías sin duplicar su registro. |
| RF-05 | Buscar productos | Una consulta permite localizar coincidencias por nombre, SKU, descripción o etiquetas. |
| RF-06 | Etiquetar productos | Un producto puede asociarse a varias etiquetas para facilitar su localización por marcas, modelos u otras características. |
| RF-07 | Ordenar por precio | El cliente puede ordenar los resultados de menor a mayor precio y viceversa. |
| RF-08 | Ordenar por nombre | El cliente puede ordenar alfabéticamente los productos. |
| RF-09 | Ordenar por novedad | El cliente puede visualizar primero los productos incorporados más recientemente. |
| RF-10 | Búsqueda sin resultados | Si no existen coincidencias, el sistema informa al cliente y permite continuar buscando. |
| RF-32 | Existencias fuera de la vista del cliente | Las existencias **no determinan la publicación**: un producto visible (RF-38) aparece en el catálogo con stock positivo, cero o negativo. **El stock no se muestra al cliente de ninguna forma**: ni la cantidad ni advertencias, insignias o textos de disponibilidad. Todos los productos visibles se muestran igual; la disponibilidad real la confirma el vendedor por WhatsApp. |
| RF-38 | Controlar visibilidad del producto | El administrador dispone de un interruptor (switch) en la interfaz de inventario para activar o desactivar individualmente la publicación de cada producto, **sea cual sea su stock**. Es la única condición de publicación: un producto desactivado no aparece en el catálogo público aunque tenga existencias, y uno activado aparece aunque su stock sea cero o negativo. |

### 5.2. Carrito de cotización

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-11 | Agregar productos | El cliente puede incorporar productos disponibles al carrito y seleccionar la cantidad deseada. Cualquier producto visible se puede agregar, sea cual sea su stock; la disponibilidad la confirma el vendedor por WhatsApp. |
| RF-12 | Modificar cantidades | El cliente puede cambiar las cantidades; los importes se actualizan de forma correspondiente. |
| RF-13 | Eliminar productos | El cliente puede retirar productos del carrito y el total se recalcula. |
| RF-14 | Consultar carrito | El carrito muestra los productos seleccionados, cantidades, precios unitarios, subtotales y total. |
| RF-15 | Conservar selección | Los productos permanecen en el carrito mientras el cliente navega y también después de recargar o cerrar y volver a abrir el navegador en el mismo dispositivo. |
| RF-16 | Revisar carrito | El cliente puede revisar los productos seleccionados y sus importes antes de contactar al negocio, sin generar documentos. |
| RF-17 | Consultar un producto individual | Desde un producto, el cliente puede abrir WhatsApp con un mensaje que identifica dicho repuesto, sin agregarlo al carrito ni modificar la selección existente. Antes de abrir WhatsApp se muestra el aviso de condiciones (RF-21). |
| RF-18 | Validar solicitud | No se permite iniciar una consulta desde un carrito vacío o con cantidades inválidas. La consulta individual es independiente del carrito. |
| RF-33 | Revalidar antes de consultar | Antes de abrir WhatsApp desde el carrito, el sistema consulta la base de datos y verifica que cada producto siga publicado (visible según el interruptor del administrador), y que su precio no haya cambiado. Un producto que dejó de estar visible se quita del carrito; si el precio cambió, se actualiza. **El stock no interviene ni genera avisos.** Si algo cambió, el carrito se actualiza, se informa al cliente qué cambió y este debe confirmar nuevamente antes de continuar. |

### 5.3. Integración con WhatsApp

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-19 | Solicitar confirmación | El cliente dispone de un botón que abre una conversación con el número comercial de Motorepuestos Canos: **+506 8565 5646**. |
| RF-20 | Preparar mensaje | WhatsApp se abre con un mensaje prellenado que solicita información y disponibilidad. Desde el carrito incluye productos, SKU, cantidades, precios unitarios, subtotales y total estimado; desde un producto incluye nombre y SKU del repuesto. No solicita nombre ni teléfono en la web. |
| RF-21 | Informar condiciones | Antes de continuar, se informa que la consulta no confirma disponibilidad, reserva ni compra. El aviso se muestra tanto en la consulta del carrito como en la consulta individual. |

El envío efectivo del mensaje lo realiza el cliente dentro de WhatsApp. El sistema no debe presentar la redirección como una venta o solicitud recibida exitosamente, dado que no puede garantizar que el cliente envíe el mensaje. La consulta por WhatsApp no descuenta stock. Después de abrir WhatsApp, la plataforma indica que el mensaje se debe enviar desde WhatsApp y permite abrirlo de nuevo; **el carrito se conserva** (no se vacía), porque el sistema no puede saber si el cliente envió el mensaje. El cliente retira los productos cuando lo desee.

### 5.4. Administración del catálogo

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-22 | Acceder al panel administrativo | Existe una URL independiente (`/admin`) que solicita inicio de sesión. |
| RF-34 | Iniciar sesión como administrador | El usuario ingresa con correo y contraseña. Solo las cuentas con rol de administrador ven las pantallas administrativas; cualquier otra cuenta recibe un mensaje de acceso denegado. |
| RF-35 | Cuentas por invitación | No existe registro público. Las cuentas administrativas se crean por invitación. El rol de administrador se asigna automáticamente al confirmar el correo, solo si este figura en la lista de administradores autorizados. |
| RF-23 | Consultar productos registrados | El administrador puede visualizar los productos del catálogo para seleccionar aquellos que necesita gestionar. |
| RF-24 | Registrar productos | El administrador puede incorporar un producto completando sus datos obligatorios. El producto queda registrado; su publicación depende del estado de visibilidad y de las reglas de existencias. |
| RF-25 | Editar productos | El administrador puede modificar nombre, SKU, precio, descripción, imagen, stock, categorías asignadas y etiquetas. Los cambios se reflejan en el catálogo. |
| RF-26 | Retirar productos | El administrador puede retirar del catálogo un producto que ya no se comercializa. Una vez retirado, deja de aparecer en las consultas públicas. |
| RF-36 | Gestionar stock | El administrador puede ajustar manualmente las existencias. Se admiten cantidades decimales para productos vendidos por fracciones y valores negativos cuando se presenten en el inventario; estos últimos se señalan en la interfaz de inventario del administrador, nunca al cliente. |
| RF-27 | Gestionar categorías | **Fase 2.** En el MVP el árbol de categorías se carga una única vez mediante script y el administrador solo puede asignar categorías existentes a los productos. |
| RF-28 | Gestionar etiquetas | El administrador puede asignar y retirar etiquetas de los productos, y crear etiquetas nuevas desde el formulario del producto. |
| RF-29 | Gestionar fotografías | El administrador puede cargar, reemplazar o asignar por primera vez la imagen individual de cada producto. La carga debe funcionar desde computadoras y dispositivos móviles, y permitir pegar una imagen copiada al portapapeles en el espacio destinado a la fotografía. |
| RF-37 | Importación masiva inicial | Los productos del inventario se cargan mediante script con SKU, nombre, precio final, stock y categoría; la imagen queda vacía y **todo producto nuevo entra oculto**: el administrador los publica poco a poco desde el panel. La regla vale para la carga inicial y para cualquier carga o actualización futura; **una actualización nunca cambia la visibilidad de los productos que ya existen**. Fase 2: importación desde el panel. |
| RF-30 | Validar información | El sistema advierte cuando detecta un SKU duplicado para que el administrador revise el caso. No debe corregir ni reemplazar automáticamente el SKU. Se validan los precios y los campos obligatorios. Se permiten cantidades de stock negativas o decimales cuando correspondan a la naturaleza del producto. |
| RF-31 | Mantener información persistente | Los productos y sus modificaciones permanecen disponibles después de cerrar y volver a abrir la aplicación, sin necesidad de modificar el código fuente. |
| RF-39 | Organizar secciones principales | El catálogo se organiza en tres secciones principales: Chasis, Eléctrico y Motor. Dentro de cada sección se ubican las categorías y subcategorías definidas para los productos. |
| RF-40 | Clasificar cascos | Existe una categoría principal para cascos, organizada en subcategorías según los tipos comercializados. |
| RF-41 | Filtrar cascos | El cliente puede filtrar los cascos por talla, color y tipo (por ejemplo: Cross, Pisteros y Modulares). Los valores se obtienen de los datos descriptivos disponibles de cada artículo y deben normalizarse para que los filtros funcionen de manera consistente. Estos filtros son **exclusivos de la categoría Cascos**. |
| RF-42 | Administrar descripciones | Únicamente un usuario con rol de administrador puede suministrar, registrar o modificar las descripciones de los productos. La plataforma no redacta ni modifica automáticamente las descripciones. |

### 5.5. Organización, filtros y contenido adicional del catálogo

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-43 | Presentar información de contacto | Motorepuestos Canos tiene un solo local. La información comercial muestra su número de WhatsApp para consultas (**8565-5646**) y los demás datos de contacto del negocio. |
| RF-44 | Mostrar información comercial | Desde la primera entrega, el sitio incluye información de contacto, redes sociales, ubicación y la sección «Quiénes somos». |
| RF-45 | Aplicar identidad visual | La interfaz mantiene la identidad de Motorepuestos Canos y agrega el rojo del logotipo a la paleta de colores de la plataforma. |

### 5.6. Sitio corporativo y navegación

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-46 | Búsqueda desde el encabezado | Una lupa en el encabezado abre un panel de búsqueda con filtro por sección o categoría, sugerencias frecuentes y resultados inmediatos; desde ahí se accede a todos los resultados. |
| RF-47 | Filtros del catálogo | El catálogo permite filtrar por sección (Chasis, Eléctrico, Motor), categoría, subcategoría y marca o modelo (etiquetas); en Cascos, además por talla, color y tipo (RF-41); en ninguna otra sección hay filtros de talla o color. Se ven los filtros activos y se pueden limpiar. En móvil, los filtros se abren en un panel. |
| RF-48 | Encabezado corporativo | Barra superior con el contacto del negocio (RF-43), dirección, horario y redes sociales; encabezado con logotipo, navegación (Inicio, Productos, Nosotros, Contacto), lupa, carrito con contador y acceso a WhatsApp. En móvil, la navegación se abre desde un menú. |
| RF-49 | Página de inicio | Incluye carrusel de mensajes principales, beneficios, secciones y categorías destacadas (incluida Cascos), productos recién agregados, «Cómo funciona», marcas, Quiénes somos y Contacto con la ubicación del local. |
| RF-50 | Pie de página | Incluye logotipo, redes sociales, navegación, secciones principales y los datos de contacto del negocio. |

## 6. Información del producto

| Campo | Condición | Consideraciones |
|---|---|---|
| SKU | Obligatorio; se debe alertar ante duplicados | Utilizar el código existente en el negocio. Si se detecta un duplicado, el sistema alerta al administrador y no modifica automáticamente el código. |
| Nombre | Obligatorio | Nombre comercial del repuesto. |
| Precio | Obligatorio, mayor que cero | Precio final de venta en colones (₡), **IVA incluido** para todos los productos, sin excepciones (versión 2.6). La exoneración de IVA solo afecta la compra del negocio a sus proveedores y no se refleja en el precio publicado. El sitio nunca calcula impuestos: muestra el precio guardado y la leyenda «IVA incluido». |
| Descripción | Suministrada por el administrador | Detalle y características relevantes del repuesto. La plataforma no genera ni modifica automáticamente este contenido. |
| Imagen | Opcional en la carga inicial | Fotografía individual correspondiente al producto; se sube desde el mantenimiento. Sin foto, se muestra una imagen genérica. |
| Stock | Obligatorio; admite enteros y decimales, incluidos valores negativos cuando corresponda | Cantidad registrada o ajustada por el administrador; solo él la ve. **No se muestra al cliente de ninguna forma** (ni cantidad ni advertencias de disponibilidad) y no determina la publicación. |
| Categorías | Una o más | Clasificación por tipo de repuesto, elegidas del árbol cargado inicialmente. |
| Etiquetas | Opcionales | Marcas, modelos y otras palabras relacionadas. |
| Talla y colores | Solo para cascos | Datos normalizados que alimentan los filtros de RF-41. En otros productos (guantes, chaquetas, botas, capas) no se registran aquí: si el administrador lo desea, los agrega como etiquetas (por ejemplo «talla M», «negro») para facilitar la búsqueda. |
| Estado de publicación | Controlado por el administrador | Un interruptor permite activar o desactivar la visibilidad del producto sin eliminarlo de la base de datos. Es la única condición de publicación; las existencias no la modifican. Al crear un producto en el panel, el interruptor se muestra de forma destacada y arranca apagado (oculto); el administrador decide antes de guardar y el mensaje de confirmación dice si quedó publicado u oculto. Los productos nuevos que llegan del Excel entran siempre ocultos, y una actualización no cambia la visibilidad de los existentes. |
| Fecha de incorporación | Automática | Permite ordenar por productos recientes. |
| Última modificación | Automática | Facilita el mantenimiento de la información. |

## 7. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | El SKU se utiliza como identificador del producto. Si se detectan SKU duplicados, el sistema genera una alerta para revisión del administrador y no los corrige automáticamente. |
| RN-02 | Todos los productos publicados deben tener precio visible. Si no tienen imagen, se muestra una imagen genérica hasta que el administrador la cargue. |
| RN-03 | Las categorías se organizan principalmente por tipo de repuesto y no exclusivamente por marca. |
| RN-04 | Un producto puede pertenecer a múltiples categorías y tener múltiples etiquetas. |
| RN-05 | Las etiquetas no implican por sí solas una garantía de compatibilidad con una motocicleta. |
| RN-06 | Las cantidades solicitadas por el cliente en el carrito deben ser números enteros positivos, hasta un máximo de 999 por producto. Esto es independiente del formato de existencias que puede manejar el inventario. |
| RN-07 | El subtotal de cada producto corresponde al precio unitario multiplicado por la cantidad solicitada. El total corresponde a la suma de los subtotales. |
| RN-08 | El stock de la plataforma es referencial mientras conviva con el sistema interno; la disponibilidad final la confirma el vendedor. El inventario admite valores negativos o decimales para los productos que lo requieran. |
| RN-09 | La disponibilidad se confirma mediante la atención comercial por WhatsApp. |
| RN-10 | La consulta por WhatsApp no genera una orden de compra, reserva, factura ni movimiento de inventario. |
| RN-11 | No se requiere registro ni autenticación para los clientes en el MVP. |
| RN-12 | Los vendedores no requieren cuentas individuales en la plataforma para este MVP. |
| RN-13 | Todos los precios se publican en colones costarricenses (₡) con el **IVA incluido**, sin excepciones. La exoneración de IVA es solo de compra del negocio y no se refleja en la web (versión 2.6). |
| RN-14 | Las existencias no publican ni ocultan productos y no se muestran al cliente de ninguna forma: con stock positivo, cero o negativo, un producto visible se muestra igual. Solo el administrador decide la visibilidad desde el panel. |
| RN-15 | Solo las cuentas con rol de administrador pueden modificar el catálogo. La restricción se aplica en la base de datos, no únicamente ocultando pantallas. |
| RN-16 | Mientras exista el sistema interno, el administrador podrá ajustar el stock de la plataforma. El stock no se muestra al cliente (RN-14); en una etapa futura, al integrar el sistema interno, se podrán sincronizar las cantidades disponibles. |
| RN-17 | Las descripciones son responsabilidad exclusiva del usuario con rol de administrador; el sistema no debe generarlas ni modificarlas automáticamente. |
| RN-18 | La publicación de cada producto depende **únicamente** de su estado de visibilidad manual. |
| RN-19 | Las fotografías de productos pueden incorporarse desde computadora o dispositivo móvil, o pegarse desde el portapapeles. |

## 8. Flujo principal del cliente

1. Ingresa a la URL pública.
2. Explora el catálogo mediante búsqueda o categorías.
3. Consulta la información de un producto.
4. Agrega uno o más productos al carrito.
5. Revisa y modifica las cantidades seleccionadas.
6. Revisa el resumen del carrito con los importes correspondientes.
7. Presiona el botón **Consultar disponibilidad por WhatsApp** (texto propuesto).
8. El sistema revalida los productos contra la base de datos. Si hubo cambios, actualiza el carrito, los informa y el cliente confirma nuevamente.
9. Se muestra el aviso de condiciones (RF-21).
10. Se abre WhatsApp con el mensaje prellenado.
11. El cliente envía el mensaje y el vendedor confirma por ese medio.

**Flujo alternativo: consulta individual.** El cliente selecciona un producto, presiona el botón de consulta por WhatsApp, ve el aviso de condiciones (RF-21) y se abre el mensaje correspondiente exclusivamente a ese producto, sin necesidad de utilizar el carrito y sin modificarlo. El cliente envía el mensaje desde WhatsApp.

## 9. Ejemplos de mensajes de WhatsApp

Los productos, códigos e importes siguientes son ilustrativos. El enlace de destino es `https://wa.me/50685655646`.

### 9.1. Consulta desde el carrito

```text
¡Hola, Motorepuestos Canos!
Me gustaría solicitar información y confirmar la disponibilidad de los siguientes productos:

1. Bujía NGK C7HSA
   SKU: NGK-C7HSA
   Cantidad: 2
   Precio unitario: ₡2.500
   Subtotal: ₡5.000

2. Filtro de aire
   SKU: FIL-001
   Cantidad: 1
   Precio unitario: ₡3.500
   Subtotal: ₡3.500

Total estimado (IVA incluido): ₡8.500

¿Podrían confirmarme la disponibilidad de estos productos?
Muchas gracias.
```

### 9.2. Consulta de un producto individual

```text
¡Hola, Motorepuestos Canos!
Me gustaría consultar información y disponibilidad de este producto:
Bujía NGK C7HSA
SKU: NGK-C7HSA
¿Podrían brindarme más información y confirmar si lo tienen disponible?
Muchas gracias.
```

El formato de los mensajes es ilustrativo; no se genera ningún PDF ni proforma independiente.

Leyenda propuesta para el carrito: «Los productos, precios y disponibilidad indicados están sujetos a confirmación por parte de Motorepuestos Canos. Precios en colones con IVA incluido. Esta consulta no constituye una reserva ni una compra confirmada».

## 10. Accesos y seguridad del MVP

| Acceso | Ruta ilustrativa | Protección |
|---|---|---|
| Cliente | `/` | Público, sin inicio de sesión. |
| Administrador | `/admin` | Inicio de sesión con correo y contraseña y rol de administrador. |

Decisiones del negocio para el MVP:

- Se implementa un **login mínimo**: si la cuenta tiene rol de administrador, se muestran las pantallas administrativas; en el MVP la única pantalla es el mantenimiento de productos.
- **El registro público está deshabilitado.** Las cuentas se crean por invitación.
- No hay gestión de usuarios ni de roles desde la interfaz en el MVP. Los correos autorizados se mantienen en una lista privada de la base de datos (no expuesta en la API); al confirmar su correo, la cuenta recibe el rol de administrador automáticamente.
- Administradores autorizados: picadof202@gmail.com y james.rivera.nunez@gmail.com. Se invitarán cuando el frontend esté listo.
- El registro público está deshabilitado en la configuración de autenticación.
- La protección real se aplica en la base de datos: solo una sesión con rol de administrador puede crear, modificar o retirar productos y subir imágenes. Ocultar pantallas en el frontend no se considera una medida de seguridad.

No se solicitará nombre, teléfono ni registro de clientes en la web. La conversación y cualquier intercambio de datos necesarios para la atención comercial ocurrirán directamente en WhatsApp.

## 11. Identidad visual

### 11.1. Paleta de colores

| Nombre | Hex | Muestra |
|---|---|---|
| Black | `#000000` | ![#000000](https://placehold.co/24x24/000000/000000.png) |
| Raven's Coat | `#040302` | ![#040302](https://placehold.co/24x24/040302/040302.png) |
| Brilliance | `#FDFDFD` | ![#FDFDFD](https://placehold.co/24x24/FDFDFD/FDFDFD.png) |
| Scandinavian Liquorice | `#1E0E0F` | ![#1E0E0F](https://placehold.co/24x24/1E0E0F/1E0E0F.png) |
| Kenyan Copper | `#6A3433` | ![#6A3433](https://placehold.co/24x24/6A3433/6A3433.png) |
| Drifting Cloud | `#D9E0DF` | ![#D9E0DF](https://placehold.co/24x24/D9E0DF/D9E0DF.png) |
| Femme Fatale | `#9E838A` | ![#9E838A](https://placehold.co/24x24/9E838A/9E838A.png) |
| Walrus | `#919D97` | ![#919D97](https://placehold.co/24x24/919D97/919D97.png) |

### 11.2. Uso propuesto (para validar con diseño)

| Rol en la interfaz | Color | Notas |
|---|---|---|
| Fondo principal | Brilliance `#FDFDFD` | Base clara del catálogo. |
| Fondo secundario / tarjetas / secciones | Drifting Cloud `#D9E0DF` | Separa bloques sin recargar. |
| Texto principal | Raven's Coat `#040302` o Black `#000000` | Contraste ~20:1 sobre fondo claro. |
| Encabezado, pie de página y barra de navegación | Scandinavian Liquorice `#1E0E0F` con texto Brilliance | Contraste 18,4:1. |
| Acción primaria (agregar al carrito, consultar por WhatsApp, guardar) | Rojo Canos `#D61118` con texto Brilliance (hover `#B30E14`) | Contraste 5,2:1. Único color de acción, usado con moderación. |
| Enlaces, etiquetas de producto, categoría sobre el nombre | Kenyan Copper `#6A3433` | Contraste 9,6:1. |
| Bordes, separadores, íconos secundarios, estados deshabilitados | Walrus `#919D97` y Femme Fatale `#9E838A` | Uso decorativo o sobre fondos oscuros. |

### 11.3. Reglas de accesibilidad

Relaciones de contraste calculadas según WCAG 2.1 (mínimo 4,5:1 para texto normal):

| Combinación | Contraste | Uso permitido |
|---|---|---|
| Raven's Coat / Black sobre Brilliance | 20,3–20,6:1 | Cualquier texto. |
| Raven's Coat / Black sobre Drifting Cloud | 15,4–15,7:1 | Cualquier texto. |
| Brilliance sobre Scandinavian Liquorice | 18,4:1 | Cualquier texto. |
| Brilliance sobre Kenyan Copper | 9,6:1 | Botones y texto. |
| Brilliance sobre Rojo Canos | 5,2:1 | Botones primarios. |
| Rojo Canos sobre Brilliance | 5,2:1 | Texto de acento (uso puntual). |
| Kenyan Copper sobre Brilliance | 9,6:1 | Enlaces, precios, títulos de acento. |
| Femme Fatale sobre Brilliance | 3,4:1 | **No usar para texto** normal; solo íconos, bordes o texto grande. |
| Walrus sobre Brilliance | 2,8:1 | **No usar para texto**; solo bordes y elementos decorativos. |
| Femme Fatale / Walrus sobre Scandinavian Liquorice | 5,4–6,6:1 | Texto secundario sobre fondo oscuro. |

Los mensajes de error y de cambios en el carrito no deben depender solo del color: deben incluir texto o ícono.

### 11.4. Tipografía y colores de apoyo

- Títulos: **Barlow Semi Condensed** (600–800). Texto: **Barlow** (400–700). Google Fonts.
- Colores de apoyo (no son de marca; se usan para legibilidad y estados): superficie `#EEF2F1`, texto secundario `#56615C` (6,3:1), éxito `#1F7A4D`, aviso `#8A5A00` sobre `#FFF4DB`, error `#A4161A` sobre `#FDECEC`.

### 11.5. Entregables de identidad visual

La página debe conservar la identidad visual de Motorepuestos Canos. El negocio proporcionará una versión del logotipo adaptada para uso web, sin números telefónicos y con fondo transparente, preferiblemente en SVG o PNG. Se deberá contar con una variante que se visualice correctamente sobre fondos claros. El color rojo del logotipo se incorporará a la paleta de la plataforma. La tipografía y los lineamientos de marca se facilitarán si se dispone de sus archivos originales.

## 12. Requerimientos no funcionales propuestos

| ID | Requerimiento | Resultado esperado |
|---|---|---|
| RNF-01 | Diseño adaptable | El catálogo y el carrito deben poder utilizarse desde teléfonos móviles, tabletas y computadoras, priorizando el móvil. |
| RNF-02 | Usabilidad | Buscar productos, agregar al carrito y consultar por WhatsApp debe ser un proceso sencillo y comprensible. |
| RNF-03 | Rendimiento | La navegación y carga de imágenes deben ser fluidas. El líder técnico propondrá objetivos medibles según el volumen del catálogo. |
| RNF-04 | Integridad | Se deben validar los datos del catálogo en la base de datos y preservar la coherencia de los importes de cotización. |
| RNF-05 | Compatibilidad | La experiencia debe funcionar en navegadores modernos y permitir abrir WhatsApp según el dispositivo del cliente. |
| RNF-06 | Mantenibilidad | Las actualizaciones del catálogo no deben requerir cambios de código ni nuevas publicaciones del frontend. |
| RNF-07 | Evolución | El modelo de datos debe permitir evolucionar hacia un e-commerce centralizado (pedidos, clientes, pagos, movimientos de inventario) sin rehacer el MVP. |
| RNF-08 | Manejo de errores | Los fallos de carga, guardado o eliminación deben comunicarse de manera comprensible, sin presentar operaciones fallidas como exitosas. |
| RNF-09 | Accesibilidad | Los textos deben cumplir un contraste mínimo de 4,5:1 según la sección 11.3. |
| RNF-10 | Seguridad | Las operaciones administrativas se restringen por rol en la base de datos; las credenciales nunca se exponen en el frontend. |

## 13. Fuera del alcance del MVP

- Pagos en línea, tarjetas, SINPE, billeteras digitales y pasarelas de pago.
- Reserva de unidades, descuento automático de inventario y bitácora de movimientos de inventario.
- Integración con el sistema interno de facturación e inventario.
- Facturación electrónica y procesamiento de ventas u órdenes de compra.
- Registro de clientes, perfiles e historial de compras.
- Cuentas individuales para vendedores y gestión de roles desde la interfaz.
- Mantenimiento de categorías desde el panel (RF-27).
- Edición de mensajes de WhatsApp y reportería desde el panel.
- Importación masiva de productos desde el panel administrativo (fase 2). La carga inicial por script sí forma parte de la fase 1 (RF-37).
- Gestión de envíos y logística.
- Generación de proformas o documentos descargables (incluidos PDF), captura de datos personales del cliente, historial de cotizaciones y automatización de WhatsApp.

El contacto, las redes sociales, la ubicación y la sección «Quiénes somos» forman parte de la fase 1. El boletín de promociones queda fuera del alcance.

## 14. Criterios de aceptación globales del MVP

El Product Owner podrá validar la entrega funcional cuando:

- [ ] Un cliente ingrese a la URL pública sin registrarse.
- [ ] Pueda buscar un producto existente por SKU, nombre, descripción o etiqueta.
- [ ] Pueda navegar por categorías y ordenar los resultados.
- [ ] Cada producto publicado muestre sus datos obligatorios, precio en colones y su fotografía o la imagen genérica.
- [ ] Un producto visible aparece en el catálogo con cualquier stock y sin ninguna indicación de existencias. Un producto oculto por el administrador no aparece aunque tenga existencias.
- [ ] Pueda agregar varios productos, modificar cantidades y retirar productos del carrito.
- [ ] Los subtotales y el total estimado del carrito sean correctos.
- [ ] El carrito se conserve después de cerrar y volver a abrir el navegador.
- [ ] Si un precio cambia o un producto se retira, el sistema lo informe antes de abrir WhatsApp. El stock no genera avisos.
- [ ] Se pueda consultar un producto individual por WhatsApp sin agregarlo al carrito y sin modificar la selección existente.
- [ ] Se abra el número +506 8565 5646 con el mensaje correspondiente al carrito o al producto individual, sin solicitar nombre, teléfono ni registro y sin generar documentos.
- [ ] No se confirme ninguna compra, reserva ni disponibilidad definitiva desde la plataforma.
- [ ] `/admin` solicite inicio de sesión y solo una cuenta con rol de administrador acceda al mantenimiento de productos.
- [ ] No exista forma de registrarse públicamente.
- [ ] Una petición directa a la API sin rol de administrador no pueda modificar productos.
- [ ] El administrador pueda registrar, editar y retirar productos, ajustar su stock (incluidos valores decimales o negativos cuando correspondan), asignar categorías y etiquetas, gestionar imágenes y controlar la visibilidad individual de los productos.
- [ ] Las descripciones solo puedan ser suministradas o modificadas por un usuario con rol de administrador.
- [ ] Los SKU duplicados generen una alerta para revisión del administrador, sin corrección automática.
- [ ] El catálogo esté organizado en las secciones Chasis, Eléctrico y Motor, y la categoría de cascos permita filtrar por talla, color y tipo.
- [ ] Las imágenes puedan cargarse desde computadora y móvil, y pegarse desde el portapapeles.
- [ ] La información comercial muestre el contacto y la ubicación del local.
- [ ] Los cambios administrativos se reflejen en el catálogo público y se conserven de forma persistente.
- [ ] La interfaz utilice la paleta definida en la sección 11 respetando las reglas de contraste.
- [ ] El flujo principal pueda ejecutarse desde un teléfono móvil y una computadora.

## 15. Definiciones del negocio y puntos por cerrar

### 15.1. Resueltos en la versión 1.2

| Tema | Decisión |
|---|---|
| Número comercial de WhatsApp | +506 8565 5646 (`wa.me/50685655646`). |
| Moneda e impuestos | Colones (₡); el precio publicado es final e **incluye el IVA** en todos los productos (versión 2.6). |
| Persistencia del carrito | Se conserva al cerrar el navegador y también después de abrir WhatsApp (versión 2.5). |
| Precios modificados durante la cotización | Se revalida contra la base de datos antes de abrir WhatsApp (RF-33). |
| Protección administrativa | Login con correo y contraseña, rol de administrador y cuentas por invitación. |
| Categorías | Carga inicial única por script; mantenimiento en fase 2. |
| Inventario | Stock básico manual en la plataforma; visión de e-commerce centralizado a futuro. |
| Identidad visual | Paleta de colores definida (sección 11). |
| Productos sin existencias | Se publican si el administrador los mantiene visibles y se muestran igual que los demás, sin advertencias (versión 2.4). |
| Imágenes | Se cargan vacías y se suben desde el mantenimiento. |
| Cuentas administrativas | picadof202@gmail.com y james.rivera.nunez@gmail.com; invitación cuando el frontend esté listo. |
| Plataforma de datos | Supabase, proyecto `uqcqafnyiguwrgykbqxx` (us-east-1, PostgreSQL 17), con 7 migraciones aplicadas (la última alinea la base con este documento; ver sección 20). |
| Carga inicial | Importación masiva por script desde `Inventario_20261204_1250.xlsx` (14.675 artículos; reemplaza a Inventario_1.xlsx). Tiene además las columnas «Cantidad Minima» y «Limite Descuento», que no se usan: el script lee las columnas por nombre e ignora las desconocidas. Los 9 SKU repetidos siguen; el cliente enviará los SKU nuevos. |
| Árbol de categorías | 15 categorías y 47 subcategorías derivadas del inventario (archivo 02_seed_categorias.sql). |

### 15.2. Decisiones y aclaraciones del negocio

| Tema | Decisión / aclaración |
|---|---|
| Descripciones | Las descripciones de los productos deberán ser suministradas estrictamente por un usuario con rol de administrador. La plataforma no deberá generarlas ni modificarlas automáticamente. |
| Calidad de datos: SKU duplicados | El sistema no corregirá automáticamente los SKU duplicados. Deberá generar una alerta para que el administrador revise cada caso y determine cómo proceder. |
| Calidad de datos: stock negativo | Si un producto presenta existencias negativas, se muestra en el catálogo, si está visible, igual que los demás: el cliente no ve ninguna advertencia (versión 2.4). La condición sí es visible en la interfaz de inventario del administrador. |
| Calidad de datos: stock decimal | Se permiten cantidades decimales para productos comercializados por fracciones, como cables, mangueras y aceites vendidos por litro o fracciones de litro. Por ejemplo, el aceite de estañón puede venderse por litros o décimas de litro. |
| Calidad de datos: precios e IVA | Hay productos cuyos precios no vienen unificados con el impuesto en el inventario. **Todos los precios de venta se calculan como precio de venta 1 × 1,13** y se publican con el IVA incluido; la exoneración que tienen algunos artículos, como ciertos cascos, es solo de compra del negocio y no cambia el precio al cliente (versión 2.6). El administrador corrige cualquier precio final desde el mantenimiento. |
| Precios menores al costo | Se mantienen identificados para revisión. No se aplicará una corrección automática; el negocio deberá confirmar el precio correcto antes de modificarlo. |
| Clasificación manual | La revisión y clasificación de los aproximadamente 1.200 artículos ubicados en «Otros repuestos» deberá realizarse manualmente. |
| Responsable del stock | El administrador podrá ajustar el stock y controlar la disponibilidad de los artículos en la plataforma. El cliente no ve el stock de ninguna forma (versión 2.4). En una etapa futura, al integrarse el sistema interno, se espera obtener de allí las cantidades disponibles. |
| Información comercial | Se confirma que contacto, redes sociales, ubicación y la sección «Quiénes somos» son necesarios desde la primera entrega. |
| Identidad visual | La página deberá mantener la identidad corporativa de Motorepuestos Canos, respetando el logotipo y sus colores. El rojo del logotipo se agregará a la paleta de la plataforma. |
| Publicación | Está pendiente definir y confirmar el dominio. Se solicita al proveedor indicar el entorno de entrega, las condiciones de publicación y el procedimiento para habilitar el acceso público. |
| Números de contacto | Motorepuestos Canos tiene un solo local (no hay sucursales). Las consultas por WhatsApp se dirigen al **8565-5646**. |
| Logotipo para web | Se proporcionará una versión del logotipo sin números telefónicos y con fondo transparente, en SVG o PNG, junto con una variante adecuada para fondos claros. |
| Tipografía | Se deberá facilitar la tipografía corporativa o confirmar si no se cuenta con un archivo específico. |

### 15.3. Requerimientos adicionales de organización y administración

Además de las decisiones anteriores, se incorporan los siguientes requerimientos para el catálogo:

1. **Estructura principal de productos:** organizar el catálogo en tres secciones principales: **Chasis, Eléctrico y Motor**. Dentro de cada sección se ubicarán las categorías y subcategorías ya definidas.
2. **Categoría de cascos:** agregar una categoría principal exclusiva para cascos y dividirla en subcategorías según los tipos comercializados.
3. **Filtros de cascos:** permitir búsquedas por talla, color y tipo de casco (Cross, Pisteros, Modulares, entre otros), utilizando los datos de los artículos y normalizándolos para que los filtros sean consistentes.
4. **Control de visibilidad:** incorporar un interruptor (switch) en la interfaz de inventario para que el administrador active o desactive la publicación de cada producto, sin eliminarlo del inventario.
5. **Carga de imágenes:** permitir cargar imágenes desde computadora y dispositivos móviles, así como copiar y pegar imágenes desde el portapapeles directamente en el espacio destinado a la fotografía del producto.

### 15.4. Puntos que requieren confirmación o gestión

- Confirmar el dominio y las condiciones técnicas de publicación con el proveedor.
- Entregar los archivos finales del logotipo para web y, si existe, la tipografía corporativa.
- Revisar manualmente los artículos clasificados como «Otros repuestos».
- Revisar los precios menores al costo antes de aplicar cambios.

## 16. Solicitud al líder técnico

Como Product Owner, solicito utilizar este documento como insumo para refinar, dimensionar y organizar el trabajo requerido por el equipo de desarrollo. La prioridad es entregar el flujo completo de consulta individual y desde el carrito junto con la capacidad de autoadministrar los productos y su stock.

Se espera que el líder técnico:

- Analice la viabilidad técnica de los requerimientos y sus dependencias.
- Proponga la arquitectura, tecnologías, modelo de datos y estrategia de persistencia adecuados.
- Descomponga el alcance en épicas, funcionalidades, historias de usuario y tareas técnicas según la metodología del equipo.
- Defina criterios técnicos complementarios, estrategia de pruebas y condiciones de despliegue.
- Identifique riesgos, bloqueos y decisiones que requieran validación del negocio.
- Presente una estimación de esfuerzo, propuesta de priorización y plan de entregas.

Como referencia técnica se ha considerado React, TypeScript y Vite para el frontend, y Supabase (base de datos PostgreSQL, Auth y Storage) como plataforma de datos y servicios backend. La base de datos ya está montada en Supabase (proyecto `uqcqafnyiguwrgykbqxx`); el diagrama de arquitectura v1.8, la carpeta de migraciones y el prototipo en Figma (sección 19) acompañan a este documento.

No se solicita incorporar funcionalidades adicionales por anticipado. Cualquier ampliación del alcance deberá ser revisada y acordada con el Product Owner.

## 17. Visión y fase 2 (referencial, no comprometida)

- Mantenimiento de categorías y subcategorías desde el panel.
- Edición de los mensajes de WhatsApp desde el panel.
- Reportería (productos más consultados, agotados, etc.).
- Gestión de usuarios y roles desde la interfaz.
- Registro de clientes y compra con SINPE y otros medios de pago.
- Pedidos, bitácora de movimientos de inventario y descuento automático de stock.
- Reemplazo progresivo del sistema interno hacia un e-commerce centralizado, lo que implicará evaluar facturación electrónica ante Hacienda.

## 18. Resultado esperado

Disponer de un catálogo virtual funcional, administrable y protegido que permita a Motorepuestos Canos iniciar su presencia comercial digital, facilite la consulta de repuestos y su disponibilidad, y reduzca la fricción al solicitar confirmación por WhatsApp, sentando las bases para evolucionar hacia un e-commerce centralizado.

## 19. Diseño y prototipo (Figma)

- **Archivo:** https://www.figma.com/design/Q6wCaH2aymjr3Bfvev88MA (plan Starter).
- **Páginas:** 01 Sitio — Escritorio (12 pantallas + guía de revisión), 02 Sitio — Móvil (14 pantallas, incluye menú y filtros), 03 Administración (8 pantallas escritorio + 4 móvil). Prototipo navegable con 176 interacciones.
- **Revisión del PO:** comentarios directamente en Figma (cuenta gratuita, permiso «puede comentar»).
- **Desfase con la versión 1.5 del PO:** el prototipo se hizo antes de estas decisiones. El frontend implementa este documento, no el prototipo, en estos puntos: contacto de un solo local (RF-43); navegación por secciones Chasis, Eléctrico y Motor y categoría Cascos (RF-39, RF-40); filtros de talla, color y tipo de casco (RF-41); sin ninguna indicación de stock para el cliente (RF-32, versión 2.4); interruptor de visibilidad (RF-38); pegado de imágenes desde el portapapeles (RF-29); alerta de SKU duplicado (RF-30); precios siempre con IVA incluido, sin tarifa por artículo (RN-13, versión 2.6); descripción opcional registrada solo por el administrador (RF-42).
- **Límites:** el plan Starter permite 3 páginas y unas 20 llamadas mensuales del conector MCP; por eso el frontend toma como referencia el HTML de las pantallas y este documento, y Figma queda para la revisión del PO.

## 20. Implementación en la base de datos (versión 1.8)

| Requerimiento | Implementación |
|---|---|
| RF-30, RN-01 — SKU duplicados | Se quitó la restricción de unicidad. La vista `admin_duplicate_skus` lista los duplicados para que el administrador los revise; nada se corrige automáticamente. |
| RF-36, RN-08 — stock decimal y negativo | `stock numeric(12,3)` sin restricción de signo. |
| RF-32, RN-14, RN-18 — publicación | Visible solo si `is_active` (versión 2.0). Columna `stock_status`: `disponible` (> 0), `agotado` (= 0) o `posible_agotado` (< 0); no afecta la visibilidad. Desde la versión 2.4 solo la lee el administrador. |
| RF-32 — el stock no se muestra al cliente | El público no tiene permiso de lectura sobre las columnas `stock` ni `stock_status`, y `search_products` no las devuelve (migración `stock_oculto_al_publico`, versión 2.4). |
| RN-13 — precios con IVA incluido | `price` es el precio final con IVA incluido para todos los productos (versión 2.6). La columna `tax_rate` se **eliminó** (versión 2.6.1, migración `20261205030636_quitar_tax_rate`) y `search_products` dejó de devolverla; la búsqueda, los filtros y `catalog_facets` funcionan igual. |
| RF-39, RF-40 — secciones y cascos | Árbol de hasta 3 niveles. **Motor**: subcategorías de motor, Transmisión, Escape, Lubricantes y químicos. **Eléctrico**: el antiguo Sistema eléctrico. **Chasis**: Frenos, Llantas y ruedas, Suspensión y dirección, Controles y manubrio, Carrocería y plásticos, Tornillería. **Cascos**: Cross, Pisteros, Modulares, Abiertos, Niños y juveniles, Visores y accesorios. Equipo del motociclista, Accesorios, Herramientas y Otros repuestos también son secciones del catálogo, después de las anteriores. |
| RF-41 — filtros de cascos | Columnas `size` (talla) y `colors` (lista de colores normalizados), **usadas solo en productos de Cascos**; el tipo es la subcategoría. `search_products(q, category_slug, filter_sizes, filter_colors, filter_tags)` y `catalog_facets(category_slug)` para armar los filtros. En otros productos la talla o el color van como etiquetas. |
| RF-05, RF-47 — búsqueda y filtro por marca o modelo | `search_products` busca sin tildes en nombre, SKU, descripción y etiquetas, e incluye las subcategorías de la categoría elegida. `filter_tags` filtra por marca o modelo: basta con que el producto tenga una de las etiquetas indicadas, sin distinguir mayúsculas. Solo devuelve productos visibles y nunca la columna `stock`. |
| RF-46, RF-47 — etiquetas frecuentes | `catalog_facets(category_slug)` devuelve, además de tallas y colores, las 30 etiquetas más usadas en la categoría. Alimentan el filtro «Marca o modelo» del catálogo y las sugerencias frecuentes de la lupa del encabezado. |
| RF-42, RN-17 — descripciones | `description` es opcional. Se vaciaron las descripciones de los 20 productos de muestra porque se redactaron durante el montaje y no las suministró el administrador. |

## 21. Observaciones al documento (resueltas el 3 de diciembre de 2026)

| # | Tema | Resolución del PO |
|---|---|---|
| 1 | RF-33 frente a RF-32 | Superado en la versión 2.0 y en la 2.4: la revalidación solo exige que el producto siga visible y con el mismo precio; el stock no interviene. |
| 2 | Importación masiva | Por script entra en la **fase 1**; desde el panel queda para la fase 2. |
| 3 | Contacto, redes, ubicación y Quiénes somos | Entran en la **fase 1**. El boletín queda fuera. |
| 4 | Color de acción | Rojo Canos `#D61118` para acciones; Kenyan Copper para enlaces y acentos. |
| 5 | Secciones del catálogo | Equipo del motociclista, Accesorios, Herramientas y Otros repuestos **forman parte del catálogo** junto con Motor, Eléctrico, Chasis y Cascos. |
| 6 | Tipos de casco | Cross, Pisteros, Modulares, Abiertos y Niños y juveniles. La clasificación por tipo será en buena medida manual; talla y color se extraen del nombre cuando es posible. |
| 7 | «Stock insuficiente» (sección 14) | Superado en la versión 2.4: solo se informa cuando el producto deja de estar visible (se retira del carrito) o cambia su precio. |
| 8 | IVA por artículo | El inventario **se carga completo**. *Superado por la decisión 15 (versión 2.6):* ya no hay tarifas por artículo ni exonerados en la web; todos los precios se calculan como precio de venta 1 × 1,13. |
| 9 | Sucursales | **Existe un solo local; no hay sucursales.** Las consultas van al 8565-5646. |
| 10 | Visibilidad y existencias (3 de diciembre de 2026) | **El administrador decide qué se publica**, sin importar si el stock es positivo, cero o negativo. Las existencias solo cambian la advertencia que ve el cliente. *Superado por la decisión 13 (versión 2.4).* |
| 11 | Visibilidad de los productos nuevos (3 y 5 de diciembre de 2026) | **Todo producto nuevo que llega del Excel entra oculto** (`is_active = false`), en la carga inicial y en cualquier carga o actualización futura; el administrador los revisa y publica poco a poco. Una actualización **nunca cambia la visibilidad** de los productos que ya existen. **Creado a mano en el panel:** el interruptor de visibilidad se muestra de forma destacada y arranca apagado (oculto); el administrador decide si queda publicado u oculto, y al guardar el mensaje dice claramente cuál de los dos quedó. *(Versión 2.7: antes, los creados a mano nacían visibles.)* |
| 12 | Talla y color fuera de Cascos (3 de diciembre de 2026) | Los filtros de talla y color existen **solo en Cascos**. En Equipo del motociclista no hay filtros de talla ni color; esos datos se aprovechan únicamente si el administrador los agrega como **etiquetas**, para que el cliente los encuentre con el buscador. La carga masiva no crea esas etiquetas automáticamente. |
| 13 | Stock y cliente (3 de diciembre de 2026) | **El stock no se muestra al cliente de ninguna forma.** Positivo, cero o negativo, todos los productos visibles se muestran igual, sin advertencias, insignias ni textos de disponibilidad. La disponibilidad real siempre se confirma por WhatsApp. La revalidación previa a WhatsApp solo revisa visibilidad y precio. El administrador sigue viendo el stock real y puede filtrar por existencias. |
| 14 | Consulta individual y carrito tras WhatsApp (4 de diciembre de 2026) | La **consulta individual** muestra el aviso de condiciones antes de abrir WhatsApp («Se abrirá WhatsApp con tu consulta ya escrita; solo tienes que enviarla.») y no toca el carrito. El **carrito se conserva** después de abrir WhatsApp; el cliente lo vacía si quiere. |
| 15 | Precios e IVA (4 de diciembre de 2026) | **Todos los precios publicados incluyen IVA; la exoneración es solo de compra del negocio y no se refleja en la web.** |
| 16 | Actualizaciones del inventario (5 de diciembre de 2026) | Cuando el cliente corrija los 9 SKU repetidos, **el SKU es la llave para reconocer productos existentes** en una carga o actualización desde Excel. Si un Excel trae un SKU repetido, **esas filas no se actualizan** y se listan en el reporte para revisión del administrador. Los productos nuevos entran ocultos y una actualización no cambia la visibilidad de los existentes (punto 11). |
