import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@/shared/ui';
import { resetRequestSchema, type ResetRequestValues } from '../../model';
import { FormAlert } from '../FormAlert/FormAlert';
import styles from '../forms.module.css';

export type ResetRequestFormProps = {
  onSubmit: (values: ResetRequestValues) => void;
  submitting: boolean;
  error?: string | null;
};

/** Correo al que se envía el enlace para definir una contraseña nueva. */
export function ResetRequestForm({ onSubmit, submitting, error }: ResetRequestFormProps) {
  const { register, handleSubmit, formState } = useForm<ResetRequestValues>({
    resolver: zodResolver(resetRequestSchema),
    defaultValues: { email: '' },
  });

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Input
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        error={formState.errors.email?.message}
        {...register('email')}
      />
      <Button type="submit" size="lg" fullWidth loading={submitting}>
        Enviar enlace
      </Button>
    </form>
  );
}
