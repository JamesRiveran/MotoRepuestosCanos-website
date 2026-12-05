import { createContext } from 'react';
import type { AdminUser } from '../model';

export type AdminSession =
  | { status: 'loading'; user: null }
  | { status: 'signed-out'; user: null }
  | { status: 'signed-in'; user: AdminUser };

export const SessionContext = createContext<AdminSession | null>(null);
