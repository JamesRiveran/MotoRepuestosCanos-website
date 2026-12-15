import { useId } from 'react';
import { Button, Modal } from '@/shared/ui';
import type { BackgroundRemoverController } from '../../hooks';
import { BackgroundControls } from './BackgroundControls';
import { BackgroundStage } from './BackgroundStage';
import styles from './BackgroundRemover.module.css';

export type BackgroundRemoverProps = {
  open: boolean;
  remover: BackgroundRemoverController;
  /** Quitando el fondo de la foto completa. */
  processing: boolean;
  /** No se pudo quitar el fondo de la foto completa. */
  error: string | null;
  onContinue: () => void;
  onKeep: () => void;
  onCancel: () => void;
};

/**
 * Paso «Quitar fondo» antes del encuadre (requerimientos v2.12): quita el fondo de un solo color
 * que toca los bordes de la foto. Se puede saltar con «Mantener el fondo».
 */
export function BackgroundRemover(props: BackgroundRemoverProps) {
  const { remover, processing } = props;
  const helpId = useId();
  return (
    <Modal
      open={props.open}
      onClose={props.onCancel}
      title="Quita el fondo"
      size="lg"
      fullScreenOnMobile
      dismissible={!processing}
      footer={
        <>
          <Button variant="secondary" onClick={props.onCancel} disabled={processing}>
            Cancelar
          </Button>
          <Button variant="secondary" onClick={props.onKeep} disabled={processing}>
            Mantener el fondo
          </Button>
          <Button onClick={props.onContinue} loading={processing} disabled={!remover.ready}>
            Continuar
          </Button>
        </>
      }
    >
      {props.error && (
        <p role="alert" className={styles.error}>
          {props.error}
        </p>
      )}
      {remover.failed ? (
        <p className={styles.help}>
          No pudimos preparar la vista previa de esta foto. Puedes mantener el fondo y seguir con el
          encuadre.
        </p>
      ) : (
        <div className={styles.layout}>
          <div className={styles.main}>
            <BackgroundStage remover={remover} describedBy={helpId} />
            <p id={helpId} className={styles.help}>
              Quitamos el fondo que toca los bordes de la foto. Si quedó fondo dentro del producto
              (por ejemplo, en un hueco), usa «Quitar también una zona» y tócalo. Con el teclado:
              activa una herramienta, mueve el punto con las flechas y presiona Enter.
            </p>
          </div>
          <BackgroundControls remover={remover} />
        </div>
      )}
      <p className="visually-hidden" aria-live="polite" data-testid="bg-status">
        {processing ? 'Quitando el fondo…' : remover.status}
      </p>
    </Modal>
  );
}
