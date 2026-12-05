import { Button, Modal } from '@/shared/ui';

export type BulkConfirmDialogProps = {
  /** Acción pendiente: publicar (true) u ocultar (false) todos los resultados; null si no hay. */
  isActive: boolean | null;
  total: number;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Confirmación antes de publicar u ocultar todos los resultados del filtro (pueden ser miles). */
export function BulkConfirmDialog({
  isActive,
  total,
  busy,
  onCancel,
  onConfirm,
}: BulkConfirmDialogProps) {
  const verb = isActive ? 'Publicar' : 'Ocultar';
  const noun = total === 1 ? 'producto' : 'productos';
  return (
    <Modal
      open={isActive !== null}
      onClose={onCancel}
      title={`¿${verb} ${total} ${noun}?`}
      size="sm"
      dismissible={!busy}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={busy} data-autofocus>
            Cancelar
          </Button>
          <Button onClick={onConfirm} loading={busy}>
            Sí, {verb.toLowerCase()}
          </Button>
        </>
      }
    >
      <p>
        {isActive
          ? `Los ${total} ${noun} que cumplen los filtros aparecerán en el catálogo.`
          : `Los ${total} ${noun} que cumplen los filtros dejarán de aparecer en el catálogo.`}{' '}
        Se puede revertir con la acción contraria.
      </p>
    </Modal>
  );
}
