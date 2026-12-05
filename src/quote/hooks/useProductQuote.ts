import { useState } from 'react';
import { whatsappUrl } from '@/shared/config';
import { buildProductMessage } from '../model';

export type ProductQuoteStep = 'idle' | 'conditions' | 'opened';

/** Consulta individual (RF-17): aviso de condiciones (RF-21) y WhatsApp. No toca el carrito. */
export function useProductQuote(product: { name: string; sku: string }) {
  const [step, setStep] = useState<ProductQuoteStep>('idle');
  return {
    step,
    whatsappHref: whatsappUrl(buildProductMessage(product)),
    open: () => setStep('conditions'),
    markOpened: () => setStep('opened'),
    close: () => setStep('idle'),
  };
}
