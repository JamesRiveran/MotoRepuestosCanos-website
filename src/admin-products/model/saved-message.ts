/** Mensaje al guardar: dice siempre si el producto quedó publicado u oculto. */
export function savedMessage({
  isNew,
  isActive,
  oldImageRemoved,
}: {
  isNew: boolean;
  isActive: boolean;
  oldImageRemoved: boolean;
}): string {
  const base = isNew
    ? isActive
      ? 'Producto creado y publicado: ya aparece en el catálogo.'
      : 'Producto creado y oculto: no aparece en el catálogo hasta que lo publiques.'
    : isActive
      ? 'Cambios guardados. El producto está publicado en el catálogo.'
      : 'Cambios guardados. El producto está oculto: no aparece en el catálogo.';
  return oldImageRemoved
    ? base
    : `${base} La foto anterior no se pudo borrar del almacenamiento (ya no se muestra).`;
}
