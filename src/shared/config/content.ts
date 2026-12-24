import { routes } from './routes';

/**
 * Contenido institucional del sitio: textos, cifras y fotos que entrega el negocio.
 * Un valor `null` significa «pendiente del negocio»: la sección o el dato no se muestra.
 * Para completar algo, se cambia solo el campo indicado en `docs/CONTENIDO_PENDIENTE.md`.
 */

/** Foto servida desde `public/` (p. ej. «/contenido/nosotros/local.webp»). */
export type ContentImage = {
  src: string;
  /** Descripción de la foto para lectores de pantalla. */
  alt: string;
};

/**
 * Foto con varios tamaños (srcset): WebP sin metadatos en `public/`, uno por ancho de
 * `PHOTO_WIDTHS`, con el nombre `{base}-{ancho}.webp`. Ancho y alto evitan saltos de diseño.
 */
export type ResponsivePhoto = ContentImage & { srcSet: string; width: number; height: number };

/** Anchos generados de cada foto institucional (proporción 4:3, salvo que se indique otra). */
export const PHOTO_WIDTHS = [480, 800, 1200, 1600] as const;

/** Proporción de las fotos de las secciones del inicio: la del mosaico (v2.22, D2). */
export const SECTION_PHOTO_ASPECT = [7, 3] as const;

/** Foto de `public/{base}-{ancho}.webp`, 4:3 o con la proporción `aspect` (ancho, alto). */
export function photo(
  base: string,
  alt: string,
  aspect: readonly [number, number] = [4, 3],
): ResponsivePhoto {
  const width = 1600; // el mayor de PHOTO_WIDTHS
  return {
    src: `${base}-800.webp`,
    srcSet: PHOTO_WIDTHS.map((w) => `${base}-${w}.webp ${w}w`).join(', '),
    width,
    height: Math.round((width * aspect[1]) / aspect[0]),
    alt,
  };
}

/** Foto de una sección del inicio (`public/inicio/secciones/{slug}-{ancho}.webp`, 7:3). */
function sectionPhoto(slug: string, alt: string): ResponsivePhoto {
  return photo(`/inicio/secciones/${slug}`, alt, SECTION_PHOTO_ASPECT);
}

/** Anchos de la foto del carrusel en pantallas angostas (la original más chica mide 1086 px). */
const HERO_NARROW_PHOTO_WIDTHS = [480, 800, 1200] as const;

/**
 * Foto del carrusel en pantallas de menos de 1024 px (AV3, 24-dic): recorte 3:2 de la original,
 * centrado en la pieza y sin fondo agregado (`public/inicio/carrusel/{slug}-{ancho}.webp`). La del
 * mosaico (7:3, la pieza a la derecha) dejaba en el celular media franja oscura y vacía.
 */
function heroNarrowPhoto(slug: string, alt: string): ResponsivePhoto {
  const base = `/inicio/carrusel/${slug}`;
  return {
    src: `${base}-800.webp`,
    srcSet: HERO_NARROW_PHOTO_WIDTHS.map((w) => `${base}-${w}.webp ${w}w`).join(', '),
    width: 1200,
    height: 800,
    alt,
  };
}

export type ContentLink = { label: string; to: string };

export type HeroSlide = {
  id: string;
  eyebrow: string | null;
  title: string;
  text: string | null;
  /**
   * Foto del slide (AV2, v2.25): en el escritorio a la derecha, fundida con el fondo oscuro; en el
   * celular, una franja arriba del texto. Sin foto se usa el fondo oscuro de la marca.
   */
  image: ResponsivePhoto | null;
  /**
   * Foto en pantallas de menos de 1024 px, donde va como franja sobre el texto (AV3): la misma
   * escena, centrada y en 3:2. Sin ella se usa `image`.
   */
  narrowImage: ResponsivePhoto | null;
  action: ContentLink | null;
};

/** Ícono de cada beneficio (se dibuja en `home`). */
export type BenefitIcon = 'catalog' | 'whatsapp' | 'price' | 'no-signup';

export type Benefit = { id: string; icon: BenefitIcon; title: string; text: string };

export type HowItWorksStep = { title: string; text: string };

export type AboutContent = {
  /** Resumen de dos o tres líneas para el inicio. Sin resumen, el inicio no muestra el bloque. */
  summary: string | null;
  /** Texto completo de Quiénes somos, un elemento por párrafo. */
  paragraphs: readonly string[] | null;
  yearsOfExperience: number | null;
  /** Fotos del local (la primera es la principal). Vacía: el logotipo sobre el fondo de la marca. */
  photos: readonly ResponsivePhoto[];
};

export type SiteContent = {
  heroSlides: readonly HeroSlide[];
  benefits: readonly Benefit[];
  howItWorks: readonly HowItWorksStep[];
  /** Marcas que vende el negocio, en el orden en que se muestran. */
  brands: readonly string[] | null;
  /** Secciones del catálogo que el inicio resalta (RF-49: incluida Cascos). */
  featuredSectionSlugs: readonly string[];
  /**
   * Foto propia del negocio para cada sección del inicio, por slug (requerimientos v2.22, decisión
   * D2). Una sección sin foto se ve sin ella (superficie con el trazo rojo); nada inventado.
   */
  sectionPhotos: Readonly<Record<string, ResponsivePhoto>>;
  about: AboutContent;
};

/*
 * Fotos de las secciones del inicio. El carrusel reusa tres (AV2, decisión del usuario del 23-dic):
 * equipo del motociclista en el primero (es el LCP del inicio), cascos y motor.
 */
const SECTION_PHOTOS = {
  motor: sectionPhoto('motor', 'Pistón en la mano frente al logo de Canos'),
  electrico: sectionPhoto('electrico', 'Estator con su cableado'),
  chasis: sectionPhoto('chasis', 'Amortiguador rojo frente al logo de Canos'),
  cascos: sectionPhoto('cascos', 'Cascos de motocross en exhibición'),
  'equipo-del-motociclista': sectionPhoto(
    'equipo-del-motociclista',
    'Chaqueta de motociclista frente al logo de Canos',
  ),
  accesorios: sectionPhoto('accesorios', 'Protector de manubrio rojo frente al logo de Canos'),
  herramientas: sectionPhoto('herramientas', 'Cargador de baterías con sus pinzas'),
} as const;

/*
 * Textos del carrusel, beneficios y «Cómo funciona»: aprobados por el usuario el 4 de diciembre
 * de 2026 (basados en RF-05, RF-17 a RF-21, RF-40, RF-41 y RN-09). El sitio tutea al cliente.
 */
export const content: SiteContent = {
  heroSlides: [
    {
      id: 'catalogo',
      // El mismo lema que business.tagline (lo vigila tagline.test.ts). No se importa business:
      // vite.config.ts importa este archivo y business trae env.ts, que no corre al compilar
      eyebrow: 'Repuestos y accesorios para tu moto',
      title: 'Repuestos para tu moto, en un solo lugar',
      text: 'Busca por nombre, SKU, marca o modelo y arma tu lista para cotizar.',
      image: SECTION_PHOTOS['equipo-del-motociclista'],
      narrowImage: heroNarrowPhoto(
        'equipo-del-motociclista',
        SECTION_PHOTOS['equipo-del-motociclista'].alt,
      ),
      action: { label: 'Ver productos', to: routes.catalog },
    },
    {
      id: 'cascos',
      eyebrow: 'Cascos',
      title: 'Encuentra tu casco por tipo, talla y color',
      text: 'Filtra los cascos para ver solo los que te sirven.',
      image: SECTION_PHOTOS.cascos,
      narrowImage: heroNarrowPhoto('cascos', SECTION_PHOTOS.cascos.alt),
      action: { label: 'Ver cascos', to: `${routes.catalog}?cat=cascos` },
    },
    {
      id: 'whatsapp',
      eyebrow: 'Consulta por WhatsApp',
      title: 'Arma tu lista y consúltala por WhatsApp',
      text: 'Te abrimos WhatsApp con la lista ya escrita. Un vendedor te confirma la disponibilidad.',
      image: SECTION_PHOTOS.motor,
      narrowImage: heroNarrowPhoto('motor', SECTION_PHOTOS.motor.alt),
      action: { label: 'Ver productos', to: routes.catalog },
    },
  ],
  benefits: [
    {
      id: 'catalogo',
      icon: 'catalog',
      title: 'Catálogo en línea',
      text: 'Repuestos ordenados por sección',
    },
    {
      id: 'whatsapp',
      icon: 'whatsapp',
      title: 'Consulta por WhatsApp',
      text: 'Te confirmamos la disponibilidad',
    },
    {
      id: 'precios',
      icon: 'price',
      title: 'Precios en colones',
      text: 'Precio final en cada producto',
    },
    {
      id: 'sin-registro',
      icon: 'no-signup',
      title: 'Sin registrarte',
      text: 'No necesitas crear una cuenta',
    },
  ],
  howItWorks: [
    {
      title: 'Busca tu repuesto',
      text: 'Usa la lupa para buscar por nombre, SKU, marca o modelo, o explora las secciones.',
    },
    {
      title: 'Arma tu lista',
      text: 'Agrega al carrito lo que necesitas y ajusta las cantidades. Verás el total estimado.',
    },
    {
      title: 'Consulta por WhatsApp',
      text: 'Envía la lista ya escrita y un vendedor te confirma la disponibilidad.',
    },
  ],
  brands: null,
  featuredSectionSlugs: ['cascos'],
  // «otros-repuestos» queda sin foto hasta que el negocio confirme la suya (CONTENIDO_PENDIENTE)
  sectionPhotos: SECTION_PHOTOS,
  about: {
    summary: null,
    paragraphs: [
      'En Motorepuestos Canos encontrarás cascos, llantas, repuestos y accesorios para tu motocicleta. Trabajamos con marcas reconocidas para ofrecerte productos que se ajusten a tus necesidades.',
      '¡Todo lo que buscas para tu moto, en un solo lugar!',
      // v2.26 (aprobada el 24-dic): el local también tiene taller
      'También tenemos taller: hacemos reparaciones y mantenimiento de todo tipo de motos.',
    ],
    yearsOfExperience: null,
    photos: [
      photo(
        '/nosotros/local-mostrador',
        'Interior de Motorepuestos Canos: asientos de moto en la pared, estantes con repuestos y llantas, y el mostrador de atención.',
      ),
      photo(
        '/nosotros/local-cascos-entrada',
        'Exhibidor de cascos junto a la entrada del local, bajo las luces hexagonales del techo.',
      ),
      photo(
        '/nosotros/local-cascos-exhibidor',
        'Estantería metálica con cascos de muchos colores, modelos y tallas.',
      ),
      photo(
        '/nosotros/local-cascos-pasillo',
        'Pasillo del local con exhibidores de cascos a ambos lados.',
      ),
    ],
  },
};
