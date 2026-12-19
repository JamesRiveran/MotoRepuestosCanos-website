# Carga masiva del inventario (fase 8)

Script de Node que se ejecuta **en la máquina local**, nunca en el navegador. Node 22.18 o superior ejecuta
TypeScript directamente (el proyecto usa Node 26); no tiene dependencias nuevas: el Excel se lee y el
reporte se escribe con `node:zlib`.

## Modo de prueba

```
npm run import:inventory -- --dry-run
npm run import:inventory -- --dry-run --file data/otro-inventario.xlsx
```

- Lee la primera hoja del Excel (por defecto `data/Inventario_20261204_1250.xlsx`). Las columnas se buscan
  **por nombre**: `Codigo Articulo`, `Nombre`, `Cantidad Actual`, `Precio Venta 1` (obligatorias) y
  `Precio Costo` (solo para el reporte). Las demás se ignoran.
- **No se conecta a Supabase ni escribe nada.**
- Deja el reporte en `data/reportes/Reporte_carga_inventario_AAAAMMDD_HHMM.xlsx` (ignorado por Git: trae
  costos). Hojas: Resumen, SKU repetidos, Stock negativo, Stock decimal, Precio menor al costo, Otros
  repuestos, Cascos sin tipo y Clasificación completa (más «No se pueden cargar» si alguna fila no sirve).

## Qué haría la carga con cada artículo

| Campo                          | Valor                                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `sku`, `name`                  | Del Excel; el nombre sin espacios repetidos                                         |
| `base_price`                   | `Precio Venta 1` (precio sin IVA), con 4 decimales (v2.15)                          |
| `tax_rate`                     | 13 en los productos nuevos; el administrador marca los exentos desde el panel       |
| `price`                        | No se escribe: es el precio final que calcula la base con la tarifa (v2.15)         |
| `stock`                        | Tal cual (decimal o negativo), con 3 decimales                                      |
| `is_active`                    | `false`: todo producto nuevo entra oculto (v2.7)                                    |
| categoría                      | Por palabras clave del nombre (`classify.ts`); si no coincide, «Otros repuestos»    |
| `size`, `colors`               | Solo en cascos, desde el nombre (`helmets.ts`); el tipo de casco es la subcategoría |
| imagen, descripción, etiquetas | Vacías: no se generan descripciones ni etiquetas automáticas                        |

El costo nunca se carga en la base.

## Archivos

- `main.ts`: línea de comandos.
- `xlsx.ts` / `xlsx-writer.ts`: lector y escritor mínimos de `.xlsx`.
- `inventory.ts`: filas del Excel → artículos (columnas por nombre).
- `classify.ts`, `helmets.ts`, `categories.ts`: categoría, tipo, talla y colores (árbol de la base del
  5 de diciembre de 2026; las reglas vienen de `docs/datos/clasificador/clasificar.py`).
- `plan.ts`: artículo → producto a cargar.
- `report.ts`: hallazgos y hojas del reporte.
- `load.ts`: comparación con la base (nuevos, existentes, excluidos).
- `database.ts`: consultas a Supabase con la clave secreta (una función por consulta).
- `apply.ts`, `rollback.ts`, `manifest.ts`, `retry.ts`: carga por lotes, reversión, lista de lo cargado y reintentos.

## Comparación con la base

La carga reconoce los productos existentes **por SKU** (requerimientos v2.7, sección 21, punto 16):

- SKU repetido en el Excel → la fila **se excluye** y queda en la hoja «Excluidos de la carga» para
  agregarla cuando el cliente entregue los códigos corregidos.
- SKU que ya existe una vez en la base → **solo se actualizan el precio sin IVA y el stock** (nunca la tarifa
  de IVA —v2.15—, la visibilidad, el nombre, las categorías, las etiquetas ni la foto). Hoja «Existentes actualizados» con antes y después.
- SKU repetido en la base → no se toca y se lista.
- El resto → producto nuevo, **oculto** y con tarifa 13.

El modo de prueba lee los productos existentes de la base (con la clave) o de un JSON
`[{ "id", "sku", "basePrice", "stock" }]` con `--existing archivo.json`.

## Carga real

```
npm run import:inventory -- --apply
```

1. Necesita la clave secreta en `.env.local` (ignorado por Git), en una línea propia **sin `#` al inicio**:
   `SUPABASE_SERVICE_ROLE_KEY=sb_secret_...`. Sin el prefijo `VITE_`, Vite nunca la expone al navegador.
   Se crea en _Project Settings → API Keys → Secret keys_; no se escribe en el chat ni en el repositorio.
2. El rol `service_role` necesita permisos sobre `products`, `product_categories` y `categories`
   (migración `carga_inventario_service_role`).
3. Comprueba que todas las categorías existan en la base; si falta alguna, no carga nada.
4. Guarda **antes de escribir** la lista de lo cargado en `data/reportes/carga_AAAAMMDD_HHMMSS.json`: los id
   de los productos nuevos (se generan en el script), los valores anteriores de los existentes y los
   excluidos. Inserta por lotes de 500 con reintentos (idempotente: reintentar un lote no duplica) y al
   final cuenta en la base que estén todos. La lista queda «completa» o «incompleta» con el error.
5. Al terminar, borrar la clave en Supabase y su línea en `.env.local`.

## Reversión

```
npm run import:inventory -- --rollback data/reportes/carga_….json --dry-run   # solo cuenta
npm run import:inventory -- --rollback data/reportes/carga_….json
```

Borra los productos creados por esa carga (por id, con sus categorías en cascada) **solo si siguen ocultos
y sin foto**: lo que el administrador ya publicó o fotografió se conserva y se informa. Devuelve a los
existentes el precio sin IVA y el stock que tenían antes. Sirve también si la carga se cortó a medias.

**Listas anteriores a la v2.15 (18-dic):** la lista guarda la versión del formato. Las de la versión 1 (como
`carga_20261205_120036.json`, la carga del 5 de diciembre) guardan **precios finales**, y desde la v2.15 la base
guarda el precio sin IVA y calcula el final: **esa lista ya no sirve para revertir la carga del 5-dic** y el
script la rechaza con un aviso. Las listas nuevas (versión 2) guardan el precio sin IVA.
