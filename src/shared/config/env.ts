import { z } from 'zod';

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url('VITE_SUPABASE_URL debe ser una URL válida'),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, 'Falta VITE_SUPABASE_PUBLISHABLE_KEY'),
  VITE_WHATSAPP_NUMBER: z
    .string()
    .regex(/^\d{8,15}$/, 'VITE_WHATSAPP_NUMBER: solo dígitos, con código de país y sin «+»'),
  VITE_STORAGE_BUCKET: z.string().min(1).default('product-images'),
});

export type Env = {
  supabaseUrl: string;
  supabasePublishableKey: string;
  whatsappNumber: string;
  storageBucket: string;
};

/** Valida las variables de entorno. Se exporta para poder probarla con valores controlados. */
export function parseEnv(source: Record<string, unknown>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const detail = result.error.issues.map((issue) => `- ${issue.message}`).join('\n');
    throw new Error(`Configuración incompleta. Revisa .env.local (ver .env.example):\n${detail}`);
  }
  const v = result.data;
  return {
    supabaseUrl: v.VITE_SUPABASE_URL,
    supabasePublishableKey: v.VITE_SUPABASE_PUBLISHABLE_KEY,
    whatsappNumber: v.VITE_WHATSAPP_NUMBER,
    storageBucket: v.VITE_STORAGE_BUCKET,
  };
}

export const env: Env = parseEnv(import.meta.env);
