import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const valid = {
  VITE_SUPABASE_URL: 'https://abc.supabase.co',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
  VITE_WHATSAPP_NUMBER: '50685655646',
  VITE_IMAGES_BASE_URL: 'https://img.ejemplo.com',
};

function without(source: Record<string, string>, key: string): Record<string, string> {
  const copy = { ...source };
  delete copy[key];
  return copy;
}

describe('parseEnv', () => {
  it('devuelve la configuración cuando todo es válido', () => {
    expect(parseEnv(valid)).toEqual({
      supabaseUrl: 'https://abc.supabase.co',
      supabasePublishableKey: 'sb_publishable_x',
      whatsappNumber: '50685655646',
      imagesBaseUrl: 'https://img.ejemplo.com/',
    });
  });

  it('sin VITE_IMAGES_BASE_URL usa el dominio de las fotos en R2', () => {
    expect(parseEnv(without(valid, 'VITE_IMAGES_BASE_URL')).imagesBaseUrl).toBe(
      'https://img.motorepuestoscanos.com/',
    );
  });

  it('deja la base de las fotos con una sola «/» final y rechaza una que no es URL', () => {
    expect(
      parseEnv({ ...valid, VITE_IMAGES_BASE_URL: 'http://localhost:4173/api/fotos//' })
        .imagesBaseUrl,
    ).toBe('http://localhost:4173/api/fotos/');
    expect(() => parseEnv({ ...valid, VITE_IMAGES_BASE_URL: 'img.ejemplo.com' })).toThrow(
      /VITE_IMAGES_BASE_URL/,
    );
    expect(() => parseEnv({ ...valid, VITE_IMAGES_BASE_URL: 'ftp://img.ejemplo.com' })).toThrow(
      /VITE_IMAGES_BASE_URL/,
    );
  });

  it('falla con un mensaje claro si falta una variable', () => {
    expect(() => parseEnv(without(valid, 'VITE_SUPABASE_URL'))).toThrow(/Configuración incompleta/);
  });

  it('rechaza un número de WhatsApp con «+»', () => {
    expect(() => parseEnv({ ...valid, VITE_WHATSAPP_NUMBER: '+50685655646' })).toThrow(
      /solo dígitos/,
    );
  });
});
