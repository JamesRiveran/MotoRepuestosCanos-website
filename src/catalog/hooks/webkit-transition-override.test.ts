import { describe, expect, it } from 'vitest';
import {
  captureWebKitTransitionOverride,
  isWebKitTransitionForced,
  WEBKIT_TRANSITION_KEY,
} from './webkit-transition-override';

function memoryStorage() {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
  return { data, storage: () => store };
}

const broken = () => {
  throw new Error('sin sessionStorage');
};

describe('interruptor de la transición en WebKit', () => {
  it('apagado por omisión', () => {
    const { storage } = memoryStorage();
    expect(isWebKitTransitionForced(storage)).toBe(false);
  });

  it('?transicion-webkit=1 lo enciende y se recuerda sin el parámetro', () => {
    const { data, storage } = memoryStorage();
    captureWebKitTransitionOverride('?transicion-webkit=1', storage);
    expect(data.get(WEBKIT_TRANSITION_KEY)).toBe('1');
    captureWebKitTransitionOverride('?orden=precio-asc', storage);
    expect(isWebKitTransitionForced(storage)).toBe(true);
  });

  it('?transicion-webkit=0 lo apaga; otro valor no cambia nada', () => {
    const { storage } = memoryStorage();
    captureWebKitTransitionOverride('?transicion-webkit=1', storage);
    captureWebKitTransitionOverride('?transicion-webkit=si', storage);
    expect(isWebKitTransitionForced(storage)).toBe(true);
    captureWebKitTransitionOverride('?transicion-webkit=0', storage);
    expect(isWebKitTransitionForced(storage)).toBe(false);
  });

  it('sin sessionStorage no falla y queda apagado', () => {
    expect(() => captureWebKitTransitionOverride('?transicion-webkit=1', broken)).not.toThrow();
    expect(isWebKitTransitionForced(broken)).toBe(false);
  });
});
