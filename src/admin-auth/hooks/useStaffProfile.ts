import { useQuery } from '@tanstack/react-query';
import { queryRoots } from '@/shared/config';
import { getStaffProfile } from '../services';

/**
 * Estado y módulos del empleado. Siempre se vuelven a pedir al entrar a una pantalla o volver a la
 * pestaña: si el administrador quitó o dio un módulo, el panel lo refleja (la base ya lo aplicó).
 */
export function useStaffProfile(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: [queryRoots.panelAccess, userId],
    queryFn: () => getStaffProfile(userId),
    enabled,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}
