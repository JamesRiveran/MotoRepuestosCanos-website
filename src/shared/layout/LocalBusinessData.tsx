import { business, localBusinessJsonLdText } from '@/shared/config';

/**
 * Datos estructurados del local (JSON-LD) para buscadores. Va en las páginas públicas; el dominio
 * sale de la página misma, así que al publicar el dominio del negocio no hay que cambiar nada.
 */
export function LocalBusinessData() {
  return (
    <script
      type="application/ld+json"
      // Contenido propio (business.ts), con «<» escapado en localBusinessJsonLdText
      dangerouslySetInnerHTML={{
        __html: localBusinessJsonLdText(business, window.location.origin),
      }}
    />
  );
}
