-- Reversa: el bucket de respaldo `product-images` vuelve a ser público (como lo dejó la migración
-- 20261201060113). Solo con aprobación: vuelve a servir las direcciones viejas y a gastar egress.
update storage.buckets set public = true where id = 'product-images';
