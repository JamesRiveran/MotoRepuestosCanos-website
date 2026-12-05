import { useState } from 'react';
import { formatCartCount, total, useCartLines, useReplaceCartLines } from '@/cart';
import { whatsappUrl } from '@/shared/config';
import { buildCartMessage, canQuote, revalidateLines, type CartChange } from '../model';
import { getCurrentProducts } from '../services';

/** Pasos de la consulta desde el carrito (sección 8, pasos 7 a 10). */
export type CartQuoteStep =
  | { name: 'idle' }
  | { name: 'checking' }
  | { name: 'error' }
  | { name: 'changes'; changes: CartChange[]; allRemoved: boolean }
  | { name: 'conditions' }
  | { name: 'opened' };

/**
 * Consultar disponibilidad por WhatsApp desde el carrito: revalida contra la base, actualiza el
 * carrito y explica los cambios, muestra el aviso de condiciones (RF-21) y deja listo el enlace.
 * WhatsApp lo abre el cliente con un enlace real (no window.open) para que el navegador no lo bloquee.
 */
export function useCartQuote() {
  const lines = useCartLines();
  const replaceLines = useReplaceCartLines();
  const [step, setStep] = useState<CartQuoteStep>({ name: 'idle' });

  const start = async () => {
    if (!canQuote(lines)) return;
    setStep({ name: 'checking' });
    try {
      const current = await getCurrentProducts(lines.map((line) => line.productId));
      const result = revalidateLines(lines, current);
      const allRemoved = result.lines.length === 0;
      // Si se retiraron todos, el carrito se vacía al cerrar el aviso: vaciarlo ya desmontaría
      // el resumen (y este diálogo) antes de que el cliente lea por qué
      if (!allRemoved) replaceLines(result.lines);
      setStep(
        result.changes.length > 0
          ? { name: 'changes', changes: result.changes, allRemoved }
          : { name: 'conditions' },
      );
    } catch {
      setStep({ name: 'error' });
    }
  };

  return {
    step,
    canQuote: canQuote(lines),
    countLabel: formatCartCount(lines),
    total: total(lines),
    whatsappHref: whatsappUrl(buildCartMessage(lines)),
    start: () => void start(),
    toConditions: () => setStep({ name: 'conditions' }),
    markOpened: () => setStep({ name: 'opened' }),
    close: () => {
      if (step.name === 'changes' && step.allRemoved) replaceLines([]);
      setStep({ name: 'idle' });
    },
  };
}
