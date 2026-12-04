import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const valid = {
  VITE_SUPABASE_URL: 'https://abc.supabase.co',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
  VITE_WHATSAPP_NUMBER: '50685655646',
  VITE_STORAGE_BUCKET: 'product-images',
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
      storageBucket: 'product-images',
    });
  });

  it('usa el bucket por defecto si no se define', () => {
    expect(parseEnv(without(valid, 'VITE_STORAGE_BUCKET')).storageBucket).toBe('product-images');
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
