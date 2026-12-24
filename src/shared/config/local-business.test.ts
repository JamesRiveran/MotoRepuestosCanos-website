import { describe, expect, it } from 'vitest';
import { emptyBusiness, fullBusiness } from '@/test/site-fixtures';
import { business } from './business';
import { localBusinessJsonLd, localBusinessJsonLdText } from './local-business';

describe('datos estructurados LocalBusiness', () => {
  it('con los datos del negocio trae nombre, dirección, teléfonos, horario, redes y ubicación', () => {
    const data = localBusinessJsonLd(business, 'https://ejemplo.cr/');
    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': ['AutoPartsStore', 'MotorcycleRepair'],
      name: 'Motorepuestos Canos',
      url: 'https://ejemplo.cr/',
      image: 'https://ejemplo.cr/og-image.png',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Centro Comercial Arelys, contiguo al Centro de Sonido',
        addressLocality: 'San Isidro de El General, Pérez Zeledón',
        addressRegion: 'San José',
        addressCountry: 'CR',
      },
      geo: { '@type': 'GeoCoordinates', latitude: 9.3755875, longitude: -83.7041138 },
      hasMap: 'https://www.google.com/maps?q=9.3755875,-83.7041138',
      openingHoursSpecification: [
        {
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '07:30',
          closes: '18:00',
        },
        { dayOfWeek: ['Saturday'], opens: '08:00', closes: '16:00' },
      ],
      sameAs: [
        'https://www.facebook.com/motorepuestoscanoscr/',
        'https://www.instagram.com/repuestoscanos_cr/',
        'https://www.tiktok.com/@canosmotore',
      ],
    });
    expect(data.telephone).toBe(`+${business.whatsapp.number}`);
    expect(data.contactPoint.map((point) => point.telephone)).toEqual([
      `+${business.whatsapp.number}`,
      '+50685577350',
    ]);
    // Sin correo (decisión del negocio) y el domingo cerrado no aparece como abierto
    expect(JSON.stringify(data)).not.toMatch(/email|Sunday/);
  });

  it('omite lo que no hay, sin inventar datos', () => {
    const data = localBusinessJsonLd(emptyBusiness, 'https://ejemplo.cr');
    expect(data).not.toHaveProperty('address');
    expect(data).not.toHaveProperty('geo');
    expect(data).not.toHaveProperty('openingHoursSpecification');
    expect(data).not.toHaveProperty('sameAs');
    expect(data.contactPoint).toHaveLength(1);
  });

  it('escapa «<» para que el JSON no pueda cerrar la etiqueta script', () => {
    const text = localBusinessJsonLdText({ ...fullBusiness, name: '</script><b>' }, 'https://a.cr');
    expect(text).not.toContain('</script>');
    expect(JSON.parse(text).name).toBe('</script><b>');
  });
});
