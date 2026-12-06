/*
 * Modo claro y oscuro (RF-54, requerimientos v2.8). Por defecto sigue la preferencia del sistema;
 * si el visitante elige uno con el botón, la elección se guarda en este navegador. El tema activo
 * vive en <html data-theme="light|dark"> y los colores salen de los tokens (src/styles/tokens.css).
 */

export type Theme = 'light' | 'dark';

/** Clave en localStorage de la elección del visitante. */
export const THEME_STORAGE_KEY = 'canos-theme';

/** Color de la barra del navegador (meta theme-color): el del encabezado en cada tema. */
export const THEME_COLORS: Record<Theme, string> = { light: '#fdfdfd', dark: '#040302' };

/** Consulta de la preferencia del sistema. */
export const DARK_QUERY = '(prefers-color-scheme: dark)';

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/** Elección guardada, o null si no hay o si el navegador no deja leer localStorage. */
export function readStoredTheme(
  storage: Pick<Storage, 'getItem'> | null = safeStorage(),
): Theme | null {
  try {
    const value = storage?.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

/** Guarda la elección. Devuelve false si no se pudo (modo privado, almacenamiento bloqueado). */
export function storeTheme(
  theme: Theme,
  storage: Pick<Storage, 'setItem'> | null = safeStorage(),
): boolean {
  try {
    if (!storage) return false;
    storage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

/** Tema del sistema operativo; claro si el navegador no lo informa. */
export function systemTheme(): Theme {
  try {
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** La elección guardada manda; si no hay, la preferencia del sistema. */
export function resolveTheme(stored: Theme | null, system: Theme): Theme {
  return stored ?? system;
}

/** Tema que ya está aplicado en la página (lo puso el script de index.html). */
export function currentTheme(root: HTMLElement = document.documentElement): Theme {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Aplica el tema a la página y al color de la barra del navegador. */
export function applyTheme(theme: Theme, doc: Document = document): void {
  doc.documentElement.dataset.theme = theme;
  doc.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.content = THEME_COLORS[theme];
  });
}

/** localStorage, o null si leerlo ya lanza un error (algunos navegadores con cookies bloqueadas). */
function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
