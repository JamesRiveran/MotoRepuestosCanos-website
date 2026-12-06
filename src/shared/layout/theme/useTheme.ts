import { useCallback, useSyncExternalStore } from 'react';
import {
  applyTheme,
  currentTheme,
  DARK_QUERY,
  readStoredTheme,
  storeTheme,
  systemTheme,
  type Theme,
} from './theme';

const CHANGE_EVENT = 'canos-theme-change';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  // Sin elección guardada, el sitio sigue al sistema también si cambia con la página abierta
  let media: MediaQueryList | null = null;
  const onSystemChange = () => {
    if (readStoredTheme() !== null) return;
    applyTheme(systemTheme());
    onChange();
  };
  try {
    media = window.matchMedia(DARK_QUERY);
    media.addEventListener('change', onSystemChange);
  } catch {
    media = null;
  }
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    media?.removeEventListener('change', onSystemChange);
  };
}

const getSnapshot = (): Theme => currentTheme();

/** Tema activo y cómo cambiarlo. La elección se guarda (si el navegador lo permite) y se aplica. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const setTheme = useCallback((next: Theme) => {
    storeTheme(next);
    applyTheme(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);
  const toggleTheme = useCallback(
    () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark'),
    [setTheme],
  );
  return { theme, setTheme, toggleTheme };
}
