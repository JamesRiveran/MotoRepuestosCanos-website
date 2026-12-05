import { useState } from 'react';
import { newId } from '../services';

/** Id fijo para un producto nuevo mientras el formulario está abierto (la foto se sube con él). */
export function useNewProductId(): string {
  const [id] = useState(newId);
  return id;
}
