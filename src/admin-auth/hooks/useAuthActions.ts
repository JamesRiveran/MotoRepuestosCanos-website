import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isPublicQueryKey, queryRoots } from '@/shared/config';
import type { LoginValues, NewPasswordValues, ResetRequestValues } from '../model';
import { requestPasswordReset, signInWithPassword, signOut, updatePassword } from '../services';

/** Ingresar. Una cuenta sin rol del panel no se queda con la sesión abierta (RF-34). */
export function useSignIn() {
  return useMutation({
    mutationFn: async ({ email, password }: LoginValues) => {
      const user = await signInWithPassword(email, password);
      if (!user.role) await signOut();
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

/**
 * Guarda la contraseña nueva. Igual que al ingresar, una cuenta sin rol no conserva la sesión. Si
 * era una contraseña temporal, la base levanta la obligación: se vuelve a pedir la ficha.
 */
export function useSetPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ password }: NewPasswordValues) => {
      const user = await updatePassword(password);
      if (!user.role) await signOut();
      return user;
    },
    // Se quita (no solo se invalida): la ficha vieja dice «contraseña temporal pendiente» y la
    // guardia la leería antes de volver a pedirla, devolviendo al empleado a esta pantalla
    onSuccess: () => queryClient.removeQueries({ queryKey: [queryRoots.panelAccess] }),
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: ({ email }: ResetRequestValues) => requestPasswordReset(email),
  });
}
