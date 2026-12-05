-- Carga masiva del inventario (fase 8): permisos para la clave secreta (rol service_role).
-- El proyecto no da acceso automático a tablas nuevas, así que service_role no podía leer ni escribir
-- productos. Solo lo necesario para la carga y su reversión. service_role ignora RLS por diseño;
-- su clave vive únicamente en .env.local de la máquina que carga y se borra al terminar.
grant select, insert, update, delete on public.products to service_role;
grant select, insert, update, delete on public.product_categories to service_role;
grant select on public.categories to service_role;
