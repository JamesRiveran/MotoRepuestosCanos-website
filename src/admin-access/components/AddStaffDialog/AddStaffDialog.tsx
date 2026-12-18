import { useState, type FormEvent } from 'react';
import { Button, Input, Modal } from '@/shared/ui';
import {
  ACCESS_TEXTS,
  DISPLAY_NAME_MAX,
  validateNewStaff,
  type NewStaffValues,
  type StaffMode,
} from '../../model';
import styles from './AddStaffDialog.module.css';

export type AddStaffDialogProps = {
  open: boolean;
  submitting: boolean;
  /** Mensaje del último intento fallido. */
  error: string | null;
  /** El correo no salió: se ofrece pasar a contraseña temporal. */
  suggestTemporary: boolean;
  onSubmit: (values: NewStaffValues) => void;
  onClose: () => void;
};

const EMPTY: NewStaffValues = { displayName: '', email: '', mode: 'invitacion' };

/** Alta de un empleado: nombre, correo y cómo entra (el administrador elige). */
export function AddStaffDialog(props: AddStaffDialogProps) {
  const t = ACCESS_TEXTS.addDialog;
  const [values, setValues] = useState<NewStaffValues>(EMPTY);
  const [errors, setErrors] = useState<ReturnType<typeof validateNewStaff>>(null);
  const set = (patch: Partial<NewStaffValues>) => setValues((v) => ({ ...v, ...patch }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateNewStaff(values);
    setErrors(found);
    if (!found) props.onSubmit(values);
  };
  const close = () => {
    setValues(EMPTY);
    setErrors(null);
    props.onClose();
  };
  const mode = (value: StaffMode, label: string, hint: string) => (
    <label className={styles.option}>
      <input
        type="radio"
        name="modo"
        value={value}
        checked={values.mode === value}
        onChange={() => set({ mode: value })}
      />
      <span>
        <strong>{label}</strong>
        <span className={styles.hint}>{hint}</span>
      </span>
    </label>
  );

  return (
    <Modal
      open={props.open}
      onClose={close}
      title={t.title}
      size="sm"
      dismissible={!props.submitting}
    >
      <form onSubmit={submit} noValidate className={styles.form}>
        <Input
          label={t.name}
          required
          maxLength={DISPLAY_NAME_MAX}
          value={values.displayName}
          onChange={(e) => set({ displayName: e.target.value })}
          error={errors?.displayName}
          data-autofocus
        />
        <Input
          label={t.email}
          type="email"
          required
          autoComplete="off"
          value={values.email}
          onChange={(e) => set({ email: e.target.value })}
          error={errors?.email}
        />
        <fieldset className={styles.modes}>
          <legend className={styles.legend}>{t.mode}</legend>
          {mode('invitacion', t.invite, t.inviteHint)}
          {mode('temporal', t.temporary, t.temporaryHint)}
        </fieldset>
        {props.error && (
          <div role="alert" className={styles.error}>
            <p>{props.error}</p>
            {props.suggestTemporary && values.mode === 'invitacion' && (
              <Button size="sm" variant="secondary" onClick={() => set({ mode: 'temporal' })}>
                {t.useTemporary}
              </Button>
            )}
          </div>
        )}
        <div className={styles.footer}>
          <Button variant="secondary" onClick={close} disabled={props.submitting}>
            {t.cancel}
          </Button>
          <Button type="submit" loading={props.submitting}>
            {t.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
