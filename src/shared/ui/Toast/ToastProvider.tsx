import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { cx } from '../internal/cx';
import { ToastContext, type ToastAction, type ToastInput, type ToastTone } from './toast-context';
import styles from './Toast.module.css';

type ToastItem = {
  id: number;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
  key?: string;
};

const ICONS: Record<ToastTone, ReactNode> = {
  success: <CheckCircle2 size={20} aria-hidden="true" />,
  error: <XCircle size={20} aria-hidden="true" />,
  info: <Info size={20} aria-hidden="true" />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    ({ message, tone = 'info', duration = 4000, action, key }: ToastInput) => {
      nextId.current += 1;
      const id = nextId.current;
      setToasts((current) => [
        ...current.filter((toast) => key === undefined || toast.key !== key),
        { id, message, tone, action, key },
      ]);
      window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.region} role="region" aria-label="Notificaciones" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cx(styles.toast, styles[toast.tone])}
            role={toast.tone === 'error' ? 'alert' : 'status'}
          >
            {ICONS[toast.tone]}
            <span className={styles.message}>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className={styles.action}
                onClick={() => {
                  toast.action?.onClick();
                  dismiss(toast.id);
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              className={styles.close}
              aria-label="Cerrar notificación"
              onClick={() => dismiss(toast.id)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
