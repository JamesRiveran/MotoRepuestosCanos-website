import { describe, expect, it, vi } from 'vitest';
import {
  installStaleChunkReload,
  STALE_RELOAD_KEY,
  STALE_RELOAD_WINDOW_MS,
} from './stale-chunk-reload';

function setup(storage: Pick<Storage, 'getItem' | 'setItem'> | 'falla' = window.sessionStorage) {
  const target = new EventTarget();
  const reload = vi.fn();
  let time = 1_000_000;
  installStaleChunkReload({
    target: target as unknown as Window,
    storage: () => {
      if (storage === 'falla') throw new Error('sin almacenamiento');
      return storage;
    },
    reload,
    now: () => time,
  });
  const fail = () => {
    const event = new Event('vite:preloadError', { cancelable: true });
    target.dispatchEvent(event);
    return event;
  };
  return { reload, fail, advance: (ms: number) => (time += ms) };
}

describe('recarga tras una publicación (vite:preloadError)', () => {
  it('recarga una vez y evita que el error siga', () => {
    window.sessionStorage.clear();
    const { reload, fail } = setup();
    expect(fail().defaultPrevented).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(window.sessionStorage.getItem(STALE_RELOAD_KEY)).toBe('1000000');
  });

  it('si ya recargó hace poco, no vuelve a recargar (sin ciclo) y deja seguir el error', () => {
    window.sessionStorage.clear();
    const { reload, fail, advance } = setup();
    fail();
    advance(10_000);
    expect(fail().defaultPrevented).toBe(false);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('pasado el plazo (otra publicación), puede recargar de nuevo', () => {
    window.sessionStorage.clear();
    const { reload, fail, advance } = setup();
    fail();
    advance(STALE_RELOAD_WINDOW_MS + 1);
    fail();
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('sin sessionStorage no recarga', () => {
    const { reload, fail } = setup('falla');
    expect(fail().defaultPrevented).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
