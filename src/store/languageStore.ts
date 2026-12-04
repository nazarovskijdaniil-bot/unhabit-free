import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LanguageCode } from '../i18n/languages';
import { LANGUAGES } from '../i18n/languages';

function detect(): LanguageCode {
  if (typeof navigator === 'undefined') return 'en';
  const nav = (navigator.language || 'en').toLowerCase();
  const exact = LANGUAGES.find((l) => l.code.toLowerCase() === nav);
  if (exact) return exact.code;
  const base = nav.split('-')[0];
  const match = LANGUAGES.find((l) => l.code.toLowerCase().split('-')[0] === base);
  return match?.code ?? 'en';
}

interface LanguageState {
  language: LanguageCode;
  setLanguage: (l: LanguageCode) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: detect(),
      setLanguage: (language) => set({ language }),
    }),
    { name: 'bhb-language' },
  ),
);