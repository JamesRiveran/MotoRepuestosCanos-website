import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { findSkuMatches } from '../services';
import { adminKeys } from './query-keys';

const DELAY = 400;

/** Productos que ya usan el SKU escrito (aviso, no error: los SKU pueden repetirse). */
export function useSkuMatches(sku: string, productId: string) {
  const [debounced, setDebounced] = useState(sku.trim());
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(sku.trim()), DELAY);
    return () => clearTimeout(timer);
  }, [sku]);

  return useQuery({
    queryKey: [...adminKeys.all, 'sku', debounced, productId],
    queryFn: () => findSkuMatches(debounced, productId),
    enabled: debounced.length > 0,
    staleTime: 10_000,
  });
}
