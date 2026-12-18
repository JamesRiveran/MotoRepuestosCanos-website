import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Button, Modal } from '@/shared/ui';
import { ACCESS_TEXTS } from '../../model';
import styles from './TemporaryPasswordDialog.module.css';

export type TemporaryPasswordDialogProps = {
  /** Nombre y contraseña recién creados; null si no hay que mostrar nada. */
  created: { displayName: string; password: string } | null;
  onClose: () => void;
};

/** Muestra la contraseña temporal una sola vez, con botón para copiarla. */
export function TemporaryPasswordDialog({ created, onClose }: TemporaryPasswordDialogProps) {
  const t = ACCESS_TEXTS.temporaryDialog;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const close = () => {
    setCopied(false);
    onClose();
  };

  return (
    <Modal
      open={created !== null}
      onClose={close}
      title={created ? t.title(created.displayName) : ''}
      size="sm"
      dismissible={false}
      footer={
        <Button onClick={close} data-autofocus>
          {t.done}
        </Button>
      }
    >
      <p>{t.body}</p>
      <div className={styles.password}>
        <code data-testid="contrasena-temporal">{created?.password}</code>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void copy()}
          leftIcon={
            copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />
          }
        >
          {copied ? t.copied : t.copy}
        </Button>
      </div>
    </Modal>
  );
}
