import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Credenciales del administrador de prueba (solo en .env.local, nunca en el repositorio)
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const PORT = 4173;

/** Sitio publicado (p. ej. la demo en Vercel). Sin la variable se prueba el build local. */
const REMOTE = process.env.E2E_BASE_URL?.replace(/\/+$/, '');

/*
 * Cada corrida guarda sus artefactos (traza, captura y video de las pruebas que fallan) en su propia
 * carpeta, para que la corrida siguiente no borre la evidencia de una falla intermitente. Se fija en
 * el proceso principal y los procesos de prueba la heredan. Las carpetas viejas se borran a mano.
 */
process.env.E2E_RUN_ID ??= new Date().toISOString().replace(/[:.]/g, '-');
const RUN_DIR = `test-results/${process.env.E2E_RUN_ID}`;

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
  outputDir: `${RUN_DIR}/artefactos`,
  reporter: [['list'], ['html', { open: 'never', outputFolder: `${RUN_DIR}/informe` }]],
  use: {
    baseURL: REMOTE ?? `http://localhost:${PORT}`,
    // Preview protegido de Vercel: archivo con la cookie de un enlace para compartir (fuera del repositorio)
    storageState: process.env.E2E_STORAGE_STATE || undefined,
    locale: 'es-CR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'movil',
      use: { ...devices['Pixel 7'] },
      testIgnore: /admin-products|admin-roles|admin-tax-rate/,
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: /admin-products|admin-image-crop|admin-background|admin-roles|admin-tax-rate/,
    },
    {
      name: 'webkit',
      use: { ...devices['iPhone 13'] },
      testIgnore: /admin-products|admin-roles|admin-tax-rate/,
    },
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
