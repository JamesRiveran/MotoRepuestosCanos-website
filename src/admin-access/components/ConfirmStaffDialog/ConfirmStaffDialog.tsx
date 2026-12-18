import { Button, Modal } from '@/shared/ui';
import { ACCESS_TEXTS } from '../../model';

export type ConfirmStaffDialogProps = {
  /** Qué se confirma y de quién; null si está cerrado. */
  request: { kind: 'deactivate' | 'remove'; displayName: string } | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Confirmación para desactivar o retirar a un empleado. */
export function ConfirmStaffDialog({
  request,
  busy,
  onCancel,
  onConfirm,
}: ConfirmStaffDialogProps) {
  const texts =
    request?.kind === 'remove' ? ACCESS_TEXTS.confirmRemove : ACCESS_TEXTS.confirmDeactivate;
  return (
    <Modal
      open={request !== null}
      onClose={onCancel}
      title={request ? texts.title(request.displayName) : ''}
      size="sm"
      dismissible={!busy}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={busy} data-autofocus>
            {ACCESS_TEXTS.addDialog.cancel}
          </Button>
          <Button onClick={onConfirm} loading={busy}>
            {texts.confirm}
          </Button>
        </>
      }
    >
      <p>{texts.body}</p>
    </Modal>
  );
}
