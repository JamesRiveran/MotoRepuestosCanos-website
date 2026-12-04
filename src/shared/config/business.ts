import { env } from './env';

/**
 * Datos del negocio. Única fuente para teléfonos, dirección y redes.
 * Un valor `null` significa «pendiente del negocio»: la interfaz no lo muestra ni lo inventa.
 * Requerimientos v1.9: un solo local, sin sucursales (RF-43).
 */
export const business = {
  name: 'Motorepuestos Canos',
  tagline: 'Taller y motorepuestos',
  whatsapp: {
    /** Formato internacional sin «+», p. ej. 50685655646 */
    number: env.whatsappNumber,
    display: '8565-5646',
  },
  address: null as string | null,
  openingHours: null as string | null,
  email: null as string | null,
  social: {
    facebook: null as string | null,
    instagram: null as string | null,
    tiktok: null as string | null,
  },
  map: {
    url: null as string | null,
  },
} as const;
