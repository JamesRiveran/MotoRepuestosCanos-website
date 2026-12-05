import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input } from '@/shared/ui';
import { loginSchema, type LoginValues } from '../../model';
import { FormAlert } from '../FormAlert/FormAlert';
import styles from '../forms.module.css';

export type LoginFormProps = {
  onSubmit: (values: LoginValues) => void;
  submitting: boolean;
  /** Error del último intento, ya traducido. */
  error?: string | null;
};

/** Correo y contraseña. Sin enlace de registro: las cuentas son por invitación (RF-35). */
export function LoginForm({ onSubmit, submitting, error }: LoginFormProps) {
  const { register, handleSubmit, formState } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors } = formState;

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Input
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <Input
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" size="lg" fullWidth loading={submitting}>
        Ingresar
      </Button>
    </form>
  );
}
