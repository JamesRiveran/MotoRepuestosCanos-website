/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_WHATSAPP_NUMBER: string;
  /** Base pública de las fotos (R2). Opcional: por omisión https://img.motorepuestoscanos.com/ */
  readonly VITE_IMAGES_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Versión de la compilación (vite.config.ts): invalida la caché guardada en cada publicación. */
declare const __BUILD_ID__: string;
