-- Bucket de respaldo `product-images` de Supabase Storage: de público a privado (aprobado el 20-dic).
-- Desde el 18-dic las fotos se sirven desde Cloudflare R2 (img.motorepuestoscanos.com) y el panel
-- ya no escribe aquí. El bucket queda como respaldo hasta la decisión del 28-dic. Al ser público,
-- cualquiera con una dirección vieja (buscadores, rastreadores, cachés) seguía descargando las
-- fotos y gastando la cuota de egress del plan gratis (5,71 / 5 GB de Cached Egress en diciembre).
-- Privado: las direcciones /storage/v1/object/public/... dejan de responder. Las políticas de
-- storage.objects no cambian: el administrador sigue pudiendo leer, subir y borrar con su sesión,
-- y la clave secreta (scripts) no pasa por RLS. Reversa: supabase/rollback/ con el mismo nombre.
update storage.buckets set public = false where id = 'product-images';
