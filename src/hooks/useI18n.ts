import { useCallback, useEffect } from 'react';
import { useLanguageStore } from '../store/languageStore';
import { translations } from '../i18n/translations';
import { languageInfo } from '../i18n/languages';
import { formatDate as baseFormatDate } from '../utils/format';

export function useI18n() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const info = languageInfo(language);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = info.dir;
    }
  }, [language, info.dir]);

  const t = useCallback(
    (phrase: string, params?: Record<string, string | number>) => {
      let text = translations[language]?.[phrase] ?? translations.en[phrase] ?? phrase;
      if (params) {
        text = text.replace(/\{(\w+)\}/g, (_, key: string) =>
          params[key] !== undefined ? String(params[key]) : `{${key}}`,
        );
      }
      return text;
    },
    [language],
  );

  const formatDate = useCallback((ts: number) => baseFormatDate(ts, language), [language]);

  return { t, language, setLanguage, dir: info.dir, isRTL: info.dir === 'rtl', formatDate, info };
}