import { queryRoots } from '@/shared/config';
import type { AdminListParams } from '../model';

export const adminKeys = {
  all: [queryRoots.adminProducts] as const,
  list: (params: AdminListParams, categoryIds: readonly string[] | null) =>
    [...adminKeys.all, 'list', params, categoryIds] as const,
  counters: () => [...adminKeys.all, 'counters'] as const,
  duplicates: () => [...adminKeys.all, 'duplicates'] as const,
  product: (id: string) => [...adminKeys.all, 'product', id] as const,
  tags: (q: string) => [...adminKeys.all, 'tags', q] as const,
};
