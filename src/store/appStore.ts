import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeMode } from '../types';

interface AppState {
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  resolvedTheme: 'light' | 'dark';
  setResolvedTheme: (t: 'light' | 'dark') => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (t) => set({ theme: t }),
      resolvedTheme: 'light',
      setResolvedTheme: (t) => set({ resolvedTheme: t }),
    }),
    { name: 'bhb-settings' },
  ),
);