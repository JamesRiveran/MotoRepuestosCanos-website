import type { BusinessInfo } from './business';

/*
 * Datos estructurados del local (schema.org, JSON-LD) para buscadores: nombre, dirección,
 * teléfonos, horario, redes y ubicación. Salen de `business`, sin repetir datos. `origin` es el
 * dominio donde se sirve el sitio (en la demo, vercel.app; al publicar, el dominio del negocio).
 */
export function localBusinessJsonLd(business: BusinessInfo, origin: string) {
  const site = origin.replace(/\/+$/, '');
  const main = `+${business.whatsapp.number}`;
  const phones = [main, ...(business.secondaryPhone ? [business.secondaryPhone.tel] : [])];
  const sameAs = Object.values(business.social).filter((url): url is string => Boolean(url));
  const { address, geo } = business;

  return {
    '@context': 'https://schema.org',
    // v2.26: el local es tienda de repuestos y también taller de motos
    '@type': ['AutoPartsStore', 'MotorcycleRepair'],
    name: business.name,
    url: `${site}/`,
    logo: `${site}/logo-canos-claro.webp`,
    image: `${site}/og-image.png`,
    telephone: main,
    contactPoint: phones.map((telephone) => ({
      '@type': 'ContactPoint',
      telephone,
      contactType: 'customer service',
      areaServed: address?.countryCode ?? 'CR',
      availableLanguage: 'es',
    })),
    ...(address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: address.street,
        addressLocality: `${address.locality}, ${address.canton}`,
        addressRegion: address.province,
        addressCountry: address.countryCode,
      },
    }),
    ...(geo && {
      geo: { '@type': 'GeoCoordinates', latitude: geo.latitude, longitude: geo.longitude },
      hasMap: `https://www.google.com/maps?q=${geo.latitude},${geo.longitude}`,
    }),
    ...(business.openingHours && {
      openingHoursSpecification: business.openingHours
        .filter((entry) => entry.opens && entry.closes)
        .map((entry) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: entry.dayOfWeek,
          opens: entry.opens,
          closes: entry.closes,
        })),
    }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

/** JSON listo para un <script type="application/ld+json">: «<» escapado para no cerrar la etiqueta. */
export function localBusinessJsonLdText(business: BusinessInfo, origin: string): string {
  // «<» → la secuencia de escape unicode de JSON (barra invertida + u003c): mismo valor al leerlo
  return JSON.stringify(localBusinessJsonLd(business, origin)).replace(
    /</g,
    `${String.fromCharCode(92)}u003c`,
  );
}
