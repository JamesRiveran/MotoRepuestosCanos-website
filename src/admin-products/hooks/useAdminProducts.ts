import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AdminListParams } from '../model';
import { getAdminCounters, listAdminProducts, listDuplicateSkus } from '../services';
import { adminKeys } from './query-keys';

/** Página del listado. Mientras llega la nueva, se conserva la anterior (sin parpadeo). */
export function useAdminProducts(
  params: AdminListParams,
  categoryIds: readonly string[] | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: adminKeys.list(params, categoryIds),
    queryFn: () => listAdminProducts(params, categoryIds),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useAdminCounters() {
  return useQuery({ queryKey: adminKeys.counters(), queryFn: getAdminCounters });
}

export function useDuplicateSkus() {
  return useQuery({ queryKey: adminKeys.duplicates(), queryFn: listDuplicateSkus });
}
