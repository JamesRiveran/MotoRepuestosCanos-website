import { env } from './env';

/** Teléfono del negocio: cómo se lee y cómo se marca. */
export type BusinessPhone = {
  /** Como se muestra, p. ej. «8557-7350». */
  display: string;
  /** Formato internacional con «+», para enlaces `tel:`, p. ej. «+50685577350». */
  tel: string;
};

export type BusinessSocial = {
  /** URL completa del perfil, p. ej. «https://www.facebook.com/…». */
  facebook: string | null;
  instagram: string | null;
  tiktok: string | null;
};

export type BusinessInfo = {
  name: string;
  tagline: string;
  whatsapp: {
    /** Formato internacional sin «+», p. ej. 50685655646 */
    number: string;
    display: string;
  };
  /** Segundo teléfono (8557-7350): en `null` hasta que el cliente confirme si se publica. */
  secondaryPhone: BusinessPhone | null;
  /** Dirección del local en una línea. */
  address: string | null;
  /** Enlace para abrir la ubicación en Google Maps. */
  mapUrl: string | null;
  /** Una línea por grupo de días, p. ej. «Lunes a viernes: 8:00 a. m. a 5:00 p. m.». */
  openingHours: readonly string[] | null;
  email: string | null;
  social: BusinessSocial;
};

/**
 * Datos del negocio. Única fuente para teléfonos, dirección, horario y redes.
 * Un valor `null` significa «pendiente del negocio»: la interfaz no lo muestra ni lo inventa.
 * Qué falta y en qué formato: `docs/CONTENIDO_PENDIENTE.md`.
 * Un solo local, sin sucursales (RF-43).
 */
export const business: BusinessInfo = {
  name: 'Motorepuestos Canos',
  tagline: 'Taller y motorepuestos',
  whatsapp: {
    number: env.whatsappNumber,
    display: '8565-5646',
  },
  secondaryPhone: null,
  address: null,
  mapUrl: null,
  openingHours: null,
  email: null,
  social: {
    facebook: null,
    instagram: null,
    tiktok: null,
  },
};
