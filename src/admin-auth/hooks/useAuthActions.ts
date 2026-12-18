import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isPublicQueryKey } from '@/shared/config';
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

/**
 * Cerrar sesión. Borra de la memoria todo lo que no es público (los datos del panel, con
 * existencias); el catálogo y las fichas quedan, porque son los mismos que ve cualquier visitante.
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSuccess: () =>
      queryClient.removeQueries({ predicate: (query) => !isPublicQueryKey(query.queryKey) }),
  });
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
