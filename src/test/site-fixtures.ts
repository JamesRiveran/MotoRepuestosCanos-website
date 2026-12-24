import { photo, type BusinessInfo, type SiteContent } from '@/shared/config';

/**
 * Datos de prueba del sitio corporativo: todo completo o todo pendiente (`null`).
 * Son inventados y solo viven en las pruebas.
 */
export const fullBusiness: BusinessInfo = {
  name: 'Motorepuestos Canos',
  tagline: 'Repuestos y accesorios para tu moto',
  whatsapp: { number: '50600000000', display: '0000-0000' },
  secondaryPhone: { display: '1111-1111', tel: '+50611111111' },
  address: {
    street: 'Calle de prueba 123',
    locality: 'Ciudad Prueba',
    canton: 'Cantón Prueba',
    province: 'Provincia',
    country: 'País',
    countryCode: 'CR',
    reference: 'Frente al parque de prueba.',
  },
  geo: { latitude: 9.9, longitude: -84.1 },
  mapUrl: 'https://maps.google.com/?q=prueba',
  mapEmbedUrl: 'https://maps.google.com/?q=prueba&output=embed',
  openingHours: [
    {
      days: 'Lunes a viernes',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '08:00',
      closes: '17:00',
    },
    { days: 'Sábado', dayOfWeek: ['Saturday'], opens: '08:00', closes: '12:00' },
    { days: 'Domingo', dayOfWeek: ['Sunday'], opens: null, closes: null },
  ],
  email: 'prueba@example.com',
  social: {
    facebook: 'https://www.facebook.com/prueba',
    instagram: 'https://www.instagram.com/prueba',
    tiktok: 'https://www.tiktok.com/@prueba',
  },
};

export const emptyBusiness: BusinessInfo = {
  ...fullBusiness,
  secondaryPhone: null,
  address: null,
  geo: null,
  mapUrl: null,
  mapEmbedUrl: null,
  openingHours: null,
  email: null,
  social: { facebook: null, instagram: null, tiktok: null },
};

export const fullContent: SiteContent = {
  heroSlides: [
    {
      id: 'uno',
      eyebrow: 'Antetítulo uno',
      title: 'Mensaje uno',
      text: 'Texto uno',
      image: photo('/contenido/inicio/uno', 'Foto uno'),
      narrowImage: photo('/contenido/inicio/uno-angosta', 'Foto uno', [3, 2]),
      action: { label: 'Acción uno', to: '/productos' },
    },
    {
      id: 'dos',
      eyebrow: null,
      title: 'Mensaje dos',
      text: null,
      image: null,
      narrowImage: null,
      action: null,
    },
  ],
  benefits: [{ id: 'b1', icon: 'catalog', title: 'Beneficio uno', text: 'Detalle uno' }],
  howItWorks: [{ title: 'Paso uno', text: 'Detalle del paso uno' }],
  brands: ['Marca A', 'Marca B'],
  featuredSectionSlugs: ['cascos'],
  sectionPhotos: { cascos: photo('/inicio/secciones/cascos', 'Cascos en exhibición') },
  about: {
    summary: 'Resumen del negocio.',
    paragraphs: ['Párrafo uno.', 'Párrafo dos.'],
    yearsOfExperience: 20,
    photos: [
      photo('/nosotros/local', 'Fachada del local'),
      photo('/nosotros/cascos', 'Exhibidor de cascos'),
    ],
  },
};

export const emptyContent: SiteContent = {
  ...fullContent,
  brands: null,
  sectionPhotos: {},
  about: { summary: null, paragraphs: null, yearsOfExperience: null, photos: [] },
};

/** Texto que nunca debe aparecer en el sitio cuando falta un dato. */
export const PLACEHOLDER_TEXT = /pendiente|\[|null|undefined/i;
