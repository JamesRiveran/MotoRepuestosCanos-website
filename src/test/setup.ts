import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// jsdom no implementa el desplazamiento; ScrollRestoration y la paginación lo usan.
// Las pruebas de scripts/ corren en Node (sin window): ahí no aplica.
if (typeof window !== 'undefined') {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
}

// Las pruebas nunca usan la red: los datos se simulan en services/.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('Las pruebas no usan la red'))),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
