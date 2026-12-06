import type { BusinessAddress, OpeningHoursEntry } from '@/shared/config';

/** Dirección completa en una línea, como se le da a un cliente. */
export function formatAddress(address: BusinessAddress): string {
  return `${[address.street, address.locality, address.canton, address.province, address.country].join(', ')}.`;
}

/** Ciudad y cantón, para espacios cortos (barra superior). */
export function formatAddressShort(address: BusinessAddress): string {
  return `${address.locality}, ${address.canton}`;
}

/** «07:30» → «7:30 a. m.»; «18:00» → «6:00 p. m.»; «12:00» → «12:00 m. d.». */
export function formatTime(time: string): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const clock = `${hours % 12 || 12}:${String(minutes).padStart(2, '0')}`;
  if (hours === 12 && minutes === 0) return `${clock} m. d.`;
  return `${clock} ${hours < 12 ? 'a. m.' : 'p. m.'}`;
}

/** Horas de un grupo de días: «7:30 a. m. – 6:00 p. m.» o «Cerrado». */
export function formatOpeningTime(entry: OpeningHoursEntry): string {
  if (!entry.opens || !entry.closes) return 'Cerrado';
  return `${formatTime(entry.opens)} – ${formatTime(entry.closes)}`;
}
