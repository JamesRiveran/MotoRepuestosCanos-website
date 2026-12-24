import { createContext } from 'react';

/**
 * Hueco de la franja «Volver» para las migas de pan de la página (auditoría AV1, v2.25): el
 * botón y las migas van en un solo renglón. `null` cuando la página no tiene franja (el inicio).
 */
export const BackCrumbsSlotContext = createContext<HTMLElement | null>(null);
