import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, PasswordInput } from '@/shared/ui';
import { newPasswordSchema, PASSWORD_MIN, type NewPasswordValues } from '../../model';
import { FormAlert } from '../FormAlert/FormAlert';
import styles from '../forms.module.css';

export type NewPasswordFormProps = {
  onSubmit: (values: NewPasswordValues) => void;
  submitting: boolean;
  error?: string | null;
};

/** Contraseña nueva y su confirmación (invitación o recuperación). */
export function NewPasswordForm({ onSubmit, submitting, error }: NewPasswordFormProps) {
  const { register, handleSubmit, formState } = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });
  const { errors } = formState;

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <PasswordInput
        label="Nueva contraseña"
        autoComplete="new-password"
        hint={`Al menos ${PASSWORD_MIN} caracteres.`}
        error={errors.password?.message}
        {...register('password')}
      />
      <PasswordInput
        label="Repite la contraseña"
        autoComplete="new-password"
        error={errors.confirm?.message}
        {...register('confirm')}
      />
      <Button type="submit" size="lg" fullWidth loading={submitting}>
        Guardar contraseña
      </Button>
    </form>
  );
}
