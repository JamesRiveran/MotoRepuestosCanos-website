import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { PanelModule } from '@/admin-auth';
import { useToast } from '@/shared/ui';
import { ACCESS_TEXTS, staffErrorMessage, type NewStaffValues, type StaffMember } from '../model';
import { createStaff, removeStaff, setStaffActive, setStaffModules } from '../services';
import { staffQueryKey } from './useStaff';

/** Alta de un empleado. El formulario muestra el error (con la sugerencia si falló el correo). */
export function useCreateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: NewStaffValues) =>
      createStaff({
        email: values.email.trim(),
        displayName: values.displayName.trim(),
        mode: values.mode,
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: staffQueryKey }),
  });
}

/** Cambios sobre empleados existentes: módulos, desactivar, reactivar y retirar. */
export function useStaffChanges() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const refresh = () => queryClient.invalidateQueries({ queryKey: staffQueryKey });
  const fail = (error: unknown) => showToast({ tone: 'error', message: staffErrorMessage(error) });
  const ok = (message: string) => showToast({ tone: 'success', message, key: 'accesos' });

  // La casilla cambia al instante; si la base rechaza el cambio, vuelve a como estaba
  const modules = useMutation({
    mutationFn: ({ userId, modules }: { userId: string; modules: PanelModule[] }) =>
      setStaffModules(userId, modules),
    onMutate: async ({ userId, modules }) => {
      await queryClient.cancelQueries({ queryKey: staffQueryKey });
      const previous = queryClient.getQueryData<StaffMember[]>(staffQueryKey);
      queryClient.setQueryData<StaffMember[]>(staffQueryKey, (list) =>
        list?.map((m) => (m.userId === userId ? { ...m, modules } : m)),
      );
      return { previous };
    },
    onSuccess: () => ok(ACCESS_TEXTS.done.modules),
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(staffQueryKey, context.previous);
      fail(error);
    },
    onSettled: refresh,
  });
  const active = useMutation({
    mutationFn: ({ userId, active }: { userId: string; active: boolean }) =>
      setStaffActive(userId, active),
    onSuccess: (_data, { active }) =>
      ok(active ? ACCESS_TEXTS.done.reactivated : ACCESS_TEXTS.done.deactivated),
    onError: fail,
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (userId: string) => removeStaff(userId),
    onSuccess: () => ok(ACCESS_TEXTS.done.removed),
    onError: fail,
    onSettled: refresh,
  });
  return { modules, active, remove };
}
