# Migración de las fotos de productos a Cloudflare R2 (18-dic)

Copia las fotos de Supabase Storage (bucket `product-images`) al bucket R2 `product-images`,
**con la misma ruta** (`products/{id}/{uuid}.{ext}`), y agrega su miniatura de 400 px
(`{uuid}-400.{ext}`). **No escribe en la base**: `image_path` no cambia. El bucket de Supabase
no se toca (se retira aparte, con aprobación, después de unos días funcionando).

Node + TypeScript sin compilar y sin dependencias nuevas: las miniaturas se generan en el
Chromium de Playwright (ya instalado para las pruebas) y la subida usa Wrangler.

## Requisitos

- `.env.local` con `VITE_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (solo para **leer** todas
  las rutas, visibles u ocultas, y para el rollback). La clave nunca se imprime.
- `npx playwright install chromium` (una vez).
- Para `--apply`: el bucket R2 creado, el dominio `img.motorepuestoscanos.com` conectado y la sesión
  de `npx wrangler login` (sin claves guardadas). Cerrarla al terminar con `npx wrangler logout`.

## Modos

```
npm run migrate:images -- --dry-run      # lee, genera miniaturas y reporta; no escribe nada
npm run migrate:images -- --apply        # sube miniatura y foto a R2 y las verifica
npm run migrate:images -- --rollback --dry-run   # lista las fotos que solo están en R2
npm run migrate:images -- --rollback     # las copia a Supabase (misma ruta, sin sobrescribir)
```

`--base <url>` cambia la dirección pública con la que se verifica (por omisión
`https://img.motorepuestoscanos.com/`).

- **--dry-run:** descarga cada foto de Supabase, genera su miniatura y consulta si ya está en R2
  (`sin-dominio` mientras el dominio no exista).
- **--apply:** sube primero la miniatura y luego la foto (así el sitio nunca pide una miniatura que
  falta), con `Cache-Control: public, max-age=31536000, immutable`, y verifica cada una por su URL
  pública: estado 200, tipo, `Cache-Control` y los mismos bytes (SHA-256) que se subieron. Una foto
  que ya está igual en R2 se salta (`ya-estaba`): se puede volver a correr sin duplicar nada.
- **--rollback:** para volver a Supabase Storage (revertir el merge del código): copia a Supabase
  las fotos de la base que no están ahí (las subidas desde el panel después del cambio).

Cada corrida deja su reporte en `data/reportes/` (ignorado por Git): `migracion_r2_prueba_….json`
o `migracion_r2_….json` (el manifiesto: ruta, productos, bytes, SHA-256, ancho y miniatura de cada
foto). Termina con código distinto de cero si alguna foto falló.

## Resultado del dry-run del 18-dic

42 fotos (WebP, ninguna compartida, ninguna ruta inválida): 2,3 MB en total (16–107 KB, 55 KB en
promedio), 41 de 1200 px y 1 de 640 px. Miniaturas de 400 px: 0,5 MB (7–20 KB, 12 KB en promedio).
