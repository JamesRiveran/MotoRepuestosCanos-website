import { business } from './business';

/** Enlace a WhatsApp del negocio, con mensaje opcional ya codificado. */
export function whatsappUrl(message?: string): string {
  const base = `https://wa.me/${business.whatsapp.number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
