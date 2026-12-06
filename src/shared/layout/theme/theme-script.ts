/// <reference lib="dom" />
import { DARK_QUERY, THEME_COLORS, THEME_STORAGE_KEY } from './theme';

/*
 * Script en línea de index.html (lo agrega vite.config.ts justo después de <meta charset>): aplica
 * el tema antes del primer pintado, para que la página no parpadee en claro al cargar en oscuro.
 * Este archivo lo importa vite.config.ts: solo importaciones relativas y sin dependencias.
 */

export type ThemeScriptConfig = {
  storageKey: string;
  darkQuery: string;
  colors: Record<'light' | 'dark', string>;
};

export const themeScriptConfig: ThemeScriptConfig = {
  storageKey: THEME_STORAGE_KEY,
  darkQuery: DARK_QUERY,
  colors: THEME_COLORS,
};

/**
 * Se serializa con toString(): debe ser autocontenida (nada de importaciones ni variables de
 * fuera). La misma regla que theme.ts: la elección guardada manda; si no, el sistema.
 */
export function initTheme(config: ThemeScriptConfig): void {
  let theme: 'light' | 'dark' = 'light';
  try {
    const stored = window.localStorage.getItem(config.storageKey);
    if (stored === 'light' || stored === 'dark') theme = stored;
    else if (window.matchMedia(config.darkQuery).matches) theme = 'dark';
  } catch {
    try {
      if (window.matchMedia(config.darkQuery).matches) theme = 'dark';
    } catch {
      // Sin acceso a nada: tema claro
    }
  }
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', config.colors[theme]);
  });
}

/** Código en línea para index.html. */
export function themeScript(config: ThemeScriptConfig = themeScriptConfig): string {
  return `(${initTheme.toString()})(${JSON.stringify(config)});`;
}
