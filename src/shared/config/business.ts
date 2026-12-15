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

/**
 * Dirección por partes: en pantalla se lee completa (`formatAddress`) y los datos estructurados
 * (JSON-LD) la necesitan separada.
 */
export type BusinessAddress = {
  /** Lugar dentro de la ciudad, p. ej. «Centro Comercial Arelys, contiguo al Centro de Sonido». */
  street: string;
  /** Distrito o ciudad, p. ej. «San Isidro de El General». */
  locality: string;
  /** Cantón, p. ej. «Pérez Zeledón». */
  canton: string;
  /** Provincia, p. ej. «San José». */
  province: string;
  country: string;
  /** Código ISO del país para los datos estructurados, p. ej. «CR». */
  countryCode: string;
  /** Punto de referencia para llegar, p. ej. «Cerca del Complejo Cultural de Pérez Zeledón.». */
  reference: string | null;
};

/** Día de la semana en inglés, como lo pide schema.org (datos estructurados). */
export type DayOfWeek =
  'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

/** Un grupo de días del horario. `opens` y `closes` en 24 h («07:30»); en `null`, cerrado. */
export type OpeningHoursEntry = {
  /** Como se lee, p. ej. «Lunes a viernes». */
  days: string;
  dayOfWeek: readonly DayOfWeek[];
  opens: string | null;
  closes: string | null;
};

/** Coordenadas del local (lugar «Motorepuestos Canos» en Google Maps). */
export type BusinessGeo = { latitude: number; longitude: number };

export type BusinessInfo = {
  name: string;
  tagline: string;
  whatsapp: {
    /** Formato internacional sin «+», p. ej. 50685655646 */
    number: string;
    display: string;
  };
  /** Segundo teléfono (llamadas). Las consultas siguen yendo solo al WhatsApp. */
  secondaryPhone: BusinessPhone | null;
  address: BusinessAddress | null;
  geo: BusinessGeo | null;
  /** «Cómo llegar»: indicaciones de Google Maps hasta el local. */
  mapUrl: string | null;
  /**
   * Mapa incrustado de Google Maps (iframe, sin clave de API). Solo en la página de Contacto:
   * en el inicio pesaría demasiado.
   */
  mapEmbedUrl: string | null;
  openingHours: readonly OpeningHoursEntry[] | null;
  /** Correo público. El negocio decidió no mostrarlo (5-dic-2026): queda en `null`. */
  email: string | null;
  social: BusinessSocial;
};

const GEO: BusinessGeo = { latitude: 9.3755875, longitude: -83.7041138 };
const LOCATION = `${GEO.latitude},${GEO.longitude}`;

const WEEKDAYS: readonly DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

/**
 * Datos del negocio. Única fuente para teléfonos, dirección, horario y redes.
 * Un valor `null` significa «no se muestra»: la interfaz no lo muestra ni lo inventa.
 * Qué falta y en qué formato: `docs/CONTENIDO_PENDIENTE.md`.
 * Un solo local, sin sucursales (RF-43).
 */
export const business: BusinessInfo = {
  name: 'Motorepuestos Canos',
  tagline: 'Repuestos y accesorios para tu moto',
  whatsapp: {
    number: env.whatsappNumber,
    display: '8565-5646',
  },
  secondaryPhone: { display: '8557-7350', tel: '+50685577350' },
  address: {
    street: 'Centro Comercial Arelys, contiguo al Centro de Sonido',
    locality: 'San Isidro de El General',
    canton: 'Pérez Zeledón',
    province: 'San José',
    country: 'Costa Rica',
    countryCode: 'CR',
    reference: 'Cerca del Complejo Cultural de Pérez Zeledón.',
  },
  geo: GEO,
  // El enlace corto que envió el negocio traía también el punto de partida de quien lo creó:
  // no se publica; se usan las coordenadas del lugar.
  mapUrl: `https://www.google.com/maps/dir/?api=1&destination=${LOCATION}`,
  mapEmbedUrl: `https://www.google.com/maps?q=${LOCATION}&z=17&output=embed`,
  openingHours: [
    { days: 'Lunes a viernes', dayOfWeek: WEEKDAYS, opens: '07:30', closes: '18:00' },
    { days: 'Sábado', dayOfWeek: ['Saturday'], opens: '08:00', closes: '16:00' },
    { days: 'Domingo', dayOfWeek: ['Sunday'], opens: null, closes: null },
  ],
  email: null,
  social: {
    facebook: 'https://www.facebook.com/motorepuestoscanoscr/',
    instagram: 'https://www.instagram.com/repuestoscanos_cr/',
    tiktok: 'https://www.tiktok.com/@canosmotore',
  },
};
