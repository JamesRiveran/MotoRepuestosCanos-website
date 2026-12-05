/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// Node ≥ 22 trae un localStorage experimental que tapa el de jsdom en las pruebas (en Node 26 está activo
// y falla sin --localstorage-file). Se apaga solo en los procesos de prueba; el navegador no se afecta.
const nodeMajor = Number(process.versions.node.split('.')[0]);

/**
 * El cliente de Supabase va en un archivo aparte (carga diferida, ver shared/supabase/get-supabase.ts),
 * pero todas las páginas públicas lo necesitan para pedir datos: se anuncia en index.html para que
 * el navegador lo descargue en paralelo con el paquete principal en vez de después.
 */
function preloadSupabaseClient(): Plugin {
  return {
    name: 'preload-supabase-client',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const chunk = Object.values(ctx.bundle ?? {}).find(
          (item) =>
            item.type === 'chunk' &&
            item.facadeModuleId?.replaceAll('\\', '/').endsWith('src/shared/supabase/client.ts'),
        );
        if (!chunk) return [];
        return [
          {
            tag: 'link',
            attrs: { rel: 'modulepreload', crossorigin: true, href: '/' + chunk.fileName },
            injectTo: 'head',
          },
        ];
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), preloadSupabaseClient()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    // Las pruebas de punta a punta (e2e/) las corre Playwright, no Vitest
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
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
