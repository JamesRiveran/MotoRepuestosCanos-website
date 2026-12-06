import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyTheme,
  currentTheme,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  systemTheme,
  THEME_COLORS,
  THEME_STORAGE_KEY,
} from './theme';
import { initTheme, themeScript, themeScriptConfig } from './theme-script';

/** Simula prefers-color-scheme (jsdom no trae matchMedia). */
function mockSystemTheme(dark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: dark && query.includes('dark'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

const failingStorage = () => ({
  getItem: () => {
    throw new Error('bloqueado');
  },
  setItem: () => {
    throw new Error('bloqueado');
  },
});

function addThemeColorMetas() {
  for (const media of ['(prefers-color-scheme: light)', '(prefers-color-scheme: dark)']) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.media = media;
    meta.content = 'x';
    document.head.appendChild(meta);
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.remove());
});

describe('reglas del tema', () => {
  it('la elección guardada manda; si no hay, la preferencia del sistema', () => {
    expect(resolveTheme('light', 'dark')).toBe('light');
    expect(resolveTheme('dark', 'light')).toBe('dark');
    expect(resolveTheme(null, 'dark')).toBe('dark');
    expect(resolveTheme(null, 'light')).toBe('light');
  });

  it('lee y guarda la elección en localStorage', () => {
    expect(readStoredTheme()).toBeNull();
    expect(storeTheme('dark')).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(readStoredTheme()).toBe('dark');
  });

  it('ignora valores guardados que no son un tema', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'morado');
    expect(readStoredTheme()).toBeNull();
  });

  it('respaldo: si localStorage falla, no rompe (sin elección guardada)', () => {
    expect(readStoredTheme(failingStorage())).toBeNull();
    expect(storeTheme('dark', failingStorage())).toBe(false);
    expect(readStoredTheme(null)).toBeNull();
    expect(storeTheme('dark', null)).toBe(false);
  });

  it('sigue la preferencia del sistema; claro si el navegador no la informa', () => {
    mockSystemTheme(true);
    expect(systemTheme()).toBe('dark');
    mockSystemTheme(false);
    expect(systemTheme()).toBe('light');
    vi.stubGlobal('matchMedia', undefined);
    expect(systemTheme()).toBe('light');
  });

  it('aplica el tema a la página y al color de la barra del navegador', () => {
    addThemeColorMetas();
    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(currentTheme()).toBe('dark');
    const colors = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map(
      (meta) => meta.content,
    );
    expect(colors).toEqual([THEME_COLORS.dark, THEME_COLORS.dark]);
  });
});

describe('script del tema en index.html', () => {
  const run = () => new Function(themeScript())();

  it('es autocontenido y usa la misma clave y los mismos colores', () => {
    expect(themeScriptConfig.storageKey).toBe(THEME_STORAGE_KEY);
    expect(themeScriptConfig.colors).toEqual(THEME_COLORS);
    mockSystemTheme(true);
    addThemeColorMetas();
    run();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      THEME_COLORS.dark,
    );
  });

  it('la elección guardada gana a la preferencia del sistema', () => {
    mockSystemTheme(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    run();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('sin elección guardada sigue al sistema', () => {
    mockSystemTheme(false);
    run();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('si localStorage lanza un error, sigue al sistema', () => {
    mockSystemTheme(true);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    initTheme(themeScriptConfig);
    expect(document.documentElement.dataset.theme).toBe('dark');
    vi.restoreAllMocks();
  });

  it('si no hay ni localStorage ni matchMedia, queda en claro', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.stubGlobal('matchMedia', undefined);
    initTheme(themeScriptConfig);
    expect(document.documentElement.dataset.theme).toBe('light');
    vi.restoreAllMocks();
  });
});
