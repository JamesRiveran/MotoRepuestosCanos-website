# Motorepuestos Canos — sitio web

Catálogo web de repuestos de moto con carrito de cotización por WhatsApp y panel de administración de productos.

- **Requerimientos:** [`docs/requerimientos/`](docs/requerimientos/Motorepuestos_Canos_Requerimientos_MVP_v1.9.md)
- **Plan de desarrollo (fases, estado y bitácora):** [`docs/PLAN_DE_DESARROLLO.md`](docs/PLAN_DE_DESARROLLO.md)
- **Arquitectura:** [`docs/arquitectura/`](docs/arquitectura/) (abrir el `.drawio` con draw.io o la extensión de VS Code)
- **Base de datos (Supabase):** [`supabase/README.md`](supabase/README.md)
- **Diseño:** [`docs/referencia-diseno/`](docs/referencia-diseno/README.md) · Figma: https://www.figma.com/design/Q6wCaH2aymjr3Bfvev88MA
- **Guía para Claude Code:** [`CLAUDE.md`](CLAUDE.md)

## Stack

React · TypeScript · Vite · Supabase (PostgreSQL, Auth, Storage).

## Puesta en marcha

El proyecto se construye por fases (ver el plan). Desde la fase 1:

```bash
cp .env.example .env.local   # completar si hace falta
npm install
npm run dev
```
