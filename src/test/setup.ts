import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// v2.24: un skeleton visible dura al menos 400 ms; con la suite entera en paralelo, una respuesta
// simulada puede tardar más de 200 ms y el contenido llega después del segundo por omisión
configure({ asyncUtilTimeout: 2000 });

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
