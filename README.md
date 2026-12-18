# Motorepuestos Canos — sitio web

Catálogo web de repuestos de moto con carrito de cotización por WhatsApp y panel de administración de productos.

- **Requerimientos:** [`docs/requerimientos/`](docs/requerimientos/Motorepuestos_Canos_Requerimientos_MVP_v2.13.md)
- **Plan de desarrollo (fases, estado y bitácora):** [`docs/PLAN_DE_DESARROLLO.md`](docs/PLAN_DE_DESARROLLO.md)
- **Arquitectura:** [`docs/arquitectura/`](docs/arquitectura/) (abrir el `.drawio` con draw.io o la extensión de VS Code)
- **Base de datos (Supabase):** [`supabase/README.md`](supabase/README.md)
- **Contenido pendiente del negocio (qué dato va en qué campo):** [`docs/CONTENIDO_PENDIENTE.md`](docs/CONTENIDO_PENDIENTE.md)
- **Diseño:** [`docs/referencia-diseno/`](docs/referencia-diseno/README.md) · Figma: https://www.figma.com/design/Q6wCaH2aymjr3Bfvev88MA
- **Guía para Claude Code:** [`CLAUDE.md`](CLAUDE.md)

## Stack

React · TypeScript · Vite · Supabase (PostgreSQL, Auth) · Cloudflare Workers y R2 (sitio y fotos de productos).

## Puesta en marcha

Requiere Node.js 20.19 o superior (o 22.12+).

```bash
cp .env.example .env.local   # en PowerShell: Copy-Item .env.example .env.local
npm install
npm run dev                  # http://localhost:5173
```

Verificación: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
