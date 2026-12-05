import { useMutation } from '@tanstack/react-query';
import type { LoginValues, NewPasswordValues, ResetRequestValues } from '../model';
import { requestPasswordReset, signInWithPassword, signOut, updatePassword } from '../services';

/** Ingresar. Una cuenta sin rol no se queda con la sesión abierta (RF-34). */
export function useSignIn() {
  return useMutation({
    mutationFn: async ({ email, password }: LoginValues) => {
      const user = await signInWithPassword(email, password);
      if (!user.isAdmin) await signOut();
      return user;
    },
  });
}

export function useSignOut() {
  return useMutation({ mutationFn: signOut });
}

/** Guarda la contraseña nueva. Igual que al ingresar, una cuenta sin rol no conserva la sesión. */
export function useSetPassword() {
  return useMutation({
    mutationFn: async ({ password }: NewPasswordValues) => {
      const user = await updatePassword(password);
      if (!user.isAdmin) await signOut();
      return user;
    },
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: ({ email }: ResetRequestValues) => requestPasswordReset(email),
  });
}
