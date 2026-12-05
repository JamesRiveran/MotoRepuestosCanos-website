# Carga masiva del inventario (fase 8)

Script de Node que se ejecuta **en la máquina local**, nunca en el navegador. Node 22.18 o superior ejecuta
TypeScript directamente (el proyecto usa Node 26); no tiene dependencias nuevas: el Excel se lee y el
reporte se escribe con `node:zlib`.

## Modo de prueba (disponible)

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
| `price`                        | `Precio Venta 1 × 1,13`, redondeado a colones (IVA incluido en todos, v2.6)         |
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

## Carga real (pendiente)

Se escribe cuando el cliente entregue los 9 SKU corregidos y el usuario la apruebe. Usará la clave
secreta de Supabase **solo en esta máquina**:

1. En Supabase: _Project Settings → API Keys → Secret keys → New secret key_ (por ejemplo,
   `carga-inventario`).
2. Pegarla en `.env.local` (ignorado por Git), en una línea propia:
   `SUPABASE_SERVICE_ROLE_KEY=sb_secret_...`. Sin el prefijo `VITE_`, Vite nunca la expone al navegador.
3. No escribirla en el chat, en el repositorio ni en otro archivo. El script la leerá de `.env.local`.
4. Al terminar la carga, borrar esa clave en Supabase (y la línea de `.env.local`).
