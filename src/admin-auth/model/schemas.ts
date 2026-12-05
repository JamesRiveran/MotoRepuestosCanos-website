import { z } from 'zod';

const email = z
  .string()
  .trim()
  .min(1, 'Escribe tu correo electrónico.')
  .pipe(z.email('Escribe un correo válido.'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña.'),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const resetRequestSchema = z.object({ email });
export type ResetRequestValues = z.infer<typeof resetRequestSchema>;

/** Supabase admite hasta 72 caracteres; se piden al menos 8. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(PASSWORD_MIN, `Usa al menos ${PASSWORD_MIN} caracteres.`)
      .max(PASSWORD_MAX, `Usa como máximo ${PASSWORD_MAX} caracteres.`),
    confirm: z.string().min(1, 'Repite la contraseña.'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'Las contraseñas no coinciden.',
  });
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
