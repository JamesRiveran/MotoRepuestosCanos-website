import { Button, Modal } from '@/shared/ui';
import { UNSAVED_CHANGES_TEXTS as t } from '../../model';

export type UnsavedChangesDialogProps = {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
};

/** «¿Salir sin guardar?»: el foco empieza en «Seguir editando», la opción que no pierde nada. */
export function UnsavedChangesDialog({ open, onStay, onLeave }: UnsavedChangesDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onStay}
      title={t.title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onLeave}>
            {t.leave}
          </Button>
          <Button onClick={onStay} data-autofocus>
            {t.stay}
          </Button>
        </>
      }
    >
      <p>{t.body}</p>
    </Modal>
  );
}
