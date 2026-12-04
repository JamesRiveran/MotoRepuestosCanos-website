import { createContext } from 'react';

export type ToastTone = 'success' | 'error' | 'info';

export type ToastInput = {
  message: string;
  tone?: ToastTone;
  /** Milisegundos antes de ocultarse. Por defecto 4000. */
  duration?: number;
  /** Botón opcional dentro del aviso (p. ej. «Ver carrito»). Al pulsarlo, el aviso se cierra. */
  action?: ToastAction;
};

export type ToastAction = { label: string; onClick: () => void };

export type ToastContextValue = {
  showToast: (toast: ToastInput) => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);
