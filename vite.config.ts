/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Node ≥ 22 trae un localStorage experimental que tapa el de jsdom en las pruebas (en Node 26 está activo
// y falla sin --localstorage-file). Se apaga solo en los procesos de prueba; el navegador no se afecta.
const nodeMajor = Number(process.versions.node.split('.')[0]);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    execArgv: nodeMajor >= 22 ? ['--no-experimental-webstorage'] : [],
    css: { modules: { classNameStrategy: 'non-scoped' } },
    // Valores de prueba: env.ts exige estas variables al importar el cliente
    env: {
      VITE_SUPABASE_URL: 'https://test.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      VITE_WHATSAPP_NUMBER: '50600000000',
      VITE_STORAGE_BUCKET: 'product-images',
    },
  },
});
