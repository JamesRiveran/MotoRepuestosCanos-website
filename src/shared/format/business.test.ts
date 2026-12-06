import { describe, expect, it } from 'vitest';
import type { BusinessAddress } from '@/shared/config';
import { formatAddress, formatAddressShort, formatOpeningTime, formatTime } from './business';

const address: BusinessAddress = {
  street: 'Centro Comercial Arelys, contiguo al Centro de Sonido',
  locality: 'San Isidro de El General',
  canton: 'Pérez Zeledón',
  province: 'San José',
  country: 'Costa Rica',
  countryCode: 'CR',
  reference: null,
};

describe('formato de los datos del negocio', () => {
  it('arma la dirección completa y la corta', () => {
    expect(formatAddress(address)).toBe(
      'Centro Comercial Arelys, contiguo al Centro de Sonido, San Isidro de El General, Pérez Zeledón, San José, Costa Rica.',
    );
    expect(formatAddressShort(address)).toBe('San Isidro de El General, Pérez Zeledón');
  });

  it('escribe las horas en 12 h con a. m. y p. m.', () => {
    expect(formatTime('07:30')).toBe('7:30 a. m.');
    expect(formatTime('18:00')).toBe('6:00 p. m.');
    expect(formatTime('12:00')).toBe('12:00 m. d.');
    expect(formatTime('00:15')).toBe('12:15 a. m.');
  });

  it('un grupo de días abierto da el rango; sin horas, «Cerrado»', () => {
    const open = {
      days: 'Sábado',
      dayOfWeek: ['Saturday'] as const,
      opens: '08:00',
      closes: '16:00',
    };
    expect(formatOpeningTime(open)).toBe('8:00 a. m. – 4:00 p. m.');
    expect(formatOpeningTime({ ...open, opens: null, closes: null })).toBe('Cerrado');
  });
});
