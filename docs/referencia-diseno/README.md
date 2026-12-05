# Referencia de diseño

Pantallas del prototipo (las mismas que están en Figma: https://www.figma.com/design/Q6wCaH2aymjr3Bfvev88MA).
Cada archivo HTML es autocontenido y se abre en el navegador; cada pantalla es un bloque `.screen` con su título en `data-title`.

| Archivo | Contenido |
|---|---|
| `sitio-escritorio.html` | 12 pantallas del sitio público a 1440 px |
| `sitio-movil.html` | 14 pantallas del sitio público a 390 px (incluye menú y filtros) |
| `admin-escritorio.html` | 8 pantallas de administración a 1440 px |
| `admin-movil.html` | 4 pantallas de administración a 390 px |
| `capturas/` | Una imagen PNG por pantalla (índice abajo) |

## Índice de capturas

**Sitio** (`sitio-escritorio_NN.png` y `sitio-movil_NN.png`)

| NN | Pantalla |
|---|---|
| 01 | Inicio |
| 02 | Búsqueda abierta (lupa del encabezado) |
| 03 | Productos |
| 04 | Productos filtrados (Frenos) |
| 05 | Sin resultados |
| 06 | Detalle de producto |
| 07 | Agregado al carrito |
| 08 | Carrito |
| 09 | Verificando precios |
| 10 | Cambio de precio |
| 11 | Aviso antes de WhatsApp |
| 12 | Carrito vacío |
| 13 | Menú (solo móvil) |
| 14 | Filtros (solo móvil) |

**Administración** (`admin-escritorio_NN.png`): 01 Login · 02 Login con error · 03 Productos · 04 Nuevo producto · 05 Validación · 06 Editar · 07 Eliminar · 08 Producto guardado.
**Administración móvil** (`admin-movil_NN.png`): 01 Login · 02 Productos · 03 Editar · 04 Eliminar.

## Importante: el documento manda sobre el diseño

El prototipo es anterior a los requerimientos v2.4. Donde no coincidan, **se implementa lo que dicen los requerimientos** (sección 19). Diferencias conocidas:

- Un solo local: el contacto no se separa por sucursales.
- Navegación por secciones: Motor, Eléctrico, Chasis, Cascos, Equipo del motociclista, Accesorios, Herramientas y Otros repuestos (el prototipo muestra las categorías antiguas).
- Cascos con filtros de tipo, talla y color; los filtros de talla y color son exclusivos de Cascos (en otras secciones esos datos van como etiquetas).
- El stock no se muestra al cliente de ninguna forma (v2.4): las advertencias de disponibilidad del prototipo no se implementan. Ningún producto se oculta por su stock; solo el administrador decide la visibilidad.
- Administración: interruptor de visibilidad, stock decimal o negativo, talla y colores (solo cascos), descripción opcional, alerta de SKU duplicados y pegado de imágenes desde el portapapeles.
- Los textos entre [corchetes] son contenido institucional pendiente del negocio.
- Precios: todos se publican con IVA incluido (requerimientos v2.6); el campo de tarifa de IVA o exonerado del prototipo no se implementa.
