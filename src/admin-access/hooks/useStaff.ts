import { useQuery } from '@tanstack/react-query';
import { queryRoots } from '@/shared/config';
import { listStaff } from '../services';

export const staffQueryKey = [queryRoots.adminStaff] as const;

/** Empleados y sus módulos. Se vuelven a pedir al entrar (pueden cambiar desde otra pestaña). */
export function useStaff() {
  return useQuery({ queryKey: staffQueryKey, queryFn: listStaff, staleTime: 0 });
}
