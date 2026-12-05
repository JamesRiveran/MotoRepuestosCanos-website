import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Credenciales del administrador de prueba (solo en .env.local, nunca en el repositorio)
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const PORT = 4173;

/** Sitio publicado (p. ej. la demo en Vercel). Sin la variable se prueba el build local. */
const REMOTE = process.env.E2E_BASE_URL?.replace(/\/+$/, '');

/**
 * Pruebas de punta a punta (fase 9) contra el build de producción (`vite preview`) y la base
 * real. Los navegadores se descargan aparte con `npx playwright install` (fuera del repositorio).
 * Las pruebas del panel escriben en la base: solo corren en Chromium y borran lo que crean.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: REMOTE ?? `http://localhost:${PORT}`,
    // Preview protegido de Vercel: archivo con la cookie de un enlace para compartir (fuera del repositorio)
    storageState: process.env.E2E_STORAGE_STATE || undefined,
    locale: 'es-CR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'movil',
      use: { ...devices['Pixel 7'] },
      testIgnore: /admin-products/,
    },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: /admin-products/ },
    { name: 'webkit', use: { ...devices['iPhone 13'] }, testIgnore: /admin-products/ },
  ],
  webServer: REMOTE
    ? undefined
    : {
        command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
