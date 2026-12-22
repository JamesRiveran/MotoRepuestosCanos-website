/**
 * Después de una publicación, una pestaña abierta con la versión anterior pide archivos que ya
 * no existen (la ficha y el panel cargan en diferido) y Vite avisa con `vite:preloadError`. La
 * página se recarga una sola vez para traer la versión nueva; la marca en sessionStorage evita
 * un ciclo si el archivo falla por otra razón (sin conexión): entonces el error sigue su curso.
 */
export const STALE_RELOAD_KEY = 'canos-reload-after-deploy';
/** Tras este tiempo otra publicación puede volver a recargar la misma pestaña. */
export const STALE_RELOAD_WINDOW_MS = 5 * 60 * 1000;

type Deps = {
  target: Pick<Window, 'addEventListener'>;
  storage: () => Pick<Storage, 'getItem' | 'setItem'>;
  reload: () => void;
  now: () => number;
};

const browserDeps = (): Deps => ({
  target: window,
  storage: () => window.sessionStorage,
  reload: () => window.location.reload(),
  now: () => Date.now(),
});

export function installStaleChunkReload(deps: Deps = browserDeps()): void {
  deps.target.addEventListener('vite:preloadError', (event) => {
    try {
      const storage = deps.storage();
      const last = Number(storage.getItem(STALE_RELOAD_KEY));
      if (last > 0 && deps.now() - last < STALE_RELOAD_WINDOW_MS) return;
      storage.setItem(STALE_RELOAD_KEY, String(deps.now()));
    } catch {
      // Sin sessionStorage no hay cómo evitar un ciclo: no se recarga
      return;
    }
    event.preventDefault();
    deps.reload();
  });
}
