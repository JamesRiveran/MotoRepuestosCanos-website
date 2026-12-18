import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useState, type ReactNode } from 'react';
import { ToastProvider } from '@/shared/ui';
import { createQueryClient, publicPersistOptions } from './query-client';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  const [persistOptions] = useState(() => publicPersistOptions());
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <ToastProvider>{children}</ToastProvider>
    </PersistQueryClientProvider>
  );
}
