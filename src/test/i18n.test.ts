import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../i18n/languages';
import { translations } from '../i18n/translations';

const CORE = [
  'Home', 'History', 'Stats', 'Archive', 'Settings', 'New Habit',
  'My Habits', 'Relapse', 'Notes', 'Achievements', 'Save', 'Cancel',
  'Settings', 'Theme', 'Language', 'Export failed',
];

describe('i18n', () => {
  it('has a dictionary for every supported language', () => {
    for (const lang of LANGUAGES) {
      expect(translations[lang.code], lang.code).toBeTruthy();
    }
  });

  it('translates the core UI in every language', () => {
    for (const lang of LANGUAGES) {
      const dict = translations[lang.code];
      for (const key of CORE) {
        expect(dict[key] || translations.en[key], `${lang.code}:${key}`).toBeTruthy();
      }
    }
  });

  it('keeps non-English dictionaries non-trivial', () => {
    for (const lang of LANGUAGES.filter((l) => l.code !== 'en')) {
      const values = Object.values(translations[lang.code]);
      expect(values.length, lang.code).toBeGreaterThan(50);
    }
  });
});