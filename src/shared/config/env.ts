/*
 * Validación de las variables de entorno. Va escrita a mano (sin Zod) porque corre al arrancar el
 * sitio y la librería pesaría en el paquete inicial; los formularios del panel sí usan Zod.
 */

export type Env = {
  supabaseUrl: string;
  supabasePublishableKey: string;
  whatsappNumber: string;
  storageBucket: string;
};

const DEFAULT_BUCKET = 'product-images';

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

function isUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Valida las variables de entorno. Se exporta para poder probarla con valores controlados. */
export function parseEnv(source: Record<string, unknown>): Env {
  const supabaseUrl = text(source.VITE_SUPABASE_URL);
  const supabasePublishableKey = text(source.VITE_SUPABASE_PUBLISHABLE_KEY);
  const whatsappNumber = text(source.VITE_WHATSAPP_NUMBER);
  const storageBucket = text(source.VITE_STORAGE_BUCKET) || DEFAULT_BUCKET;

  const problems = [
    !isUrl(supabaseUrl) && 'VITE_SUPABASE_URL debe ser una URL válida',
    !supabasePublishableKey && 'Falta VITE_SUPABASE_PUBLISHABLE_KEY',
    !/^\d{8,15}$/.test(whatsappNumber) &&
      'VITE_WHATSAPP_NUMBER: solo dígitos, con código de país y sin «+»',
  ].filter((problem): problem is string => typeof problem === 'string');

  if (problems.length > 0) {
    const detail = problems.map((problem) => `- ${problem}`).join('\n');
    throw new Error(`Configuración incompleta. Revisa .env.local (ver .env.example):\n${detail}`);
  }
  return { supabaseUrl, supabasePublishableKey, whatsappNumber, storageBucket };
}

export const env: Env = parseEnv(import.meta.env);
