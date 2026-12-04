export type LanguageCode =
  | 'en' | 'ru' | 'es' | 'pt' | 'de' | 'fr' | 'it' | 'nl'
  | 'pl' | 'uk' | 'tr' | 'ar' | 'hi' | 'id' | 'vi' | 'th'
  | 'ja' | 'ko' | 'zh' | 'zh-TW' | 'fa' | 'he' | 'sv' | 'ro';

export interface LanguageInfo {
  code: LanguageCode;
  name: string; // native name
  english: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'en', name: 'English', english: 'English', dir: 'ltr' },
  { code: 'ru', name: 'Русский', english: 'Russian', dir: 'ltr' },
  { code: 'es', name: 'Español', english: 'Spanish', dir: 'ltr' },
  { code: 'pt', name: 'Português', english: 'Portuguese', dir: 'ltr' },
  { code: 'de', name: 'Deutsch', english: 'German', dir: 'ltr' },
  { code: 'fr', name: 'Français', english: 'French', dir: 'ltr' },
  { code: 'it', name: 'Italiano', english: 'Italian', dir: 'ltr' },
  { code: 'nl', name: 'Nederlands', english: 'Dutch', dir: 'ltr' },
  { code: 'pl', name: 'Polski', english: 'Polish', dir: 'ltr' },
  { code: 'uk', name: 'Українська', english: 'Ukrainian', dir: 'ltr' },
  { code: 'tr', name: 'Türkçe', english: 'Turkish', dir: 'ltr' },
  { code: 'ar', name: 'العربية', english: 'Arabic', dir: 'rtl' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi', dir: 'ltr' },
  { code: 'id', name: 'Bahasa Indonesia', english: 'Indonesian', dir: 'ltr' },
  { code: 'vi', name: 'Tiếng Việt', english: 'Vietnamese', dir: 'ltr' },
  { code: 'th', name: 'ไทย', english: 'Thai', dir: 'ltr' },
  { code: 'ja', name: '日本語', english: 'Japanese', dir: 'ltr' },
  { code: 'ko', name: '한국어', english: 'Korean', dir: 'ltr' },
  { code: 'zh', name: '简体中文', english: 'Chinese (Simplified)', dir: 'ltr' },
  { code: 'zh-TW', name: '繁體中文', english: 'Chinese (Traditional)', dir: 'ltr' },
  { code: 'fa', name: 'فارسی', english: 'Persian', dir: 'rtl' },
  { code: 'he', name: 'עברית', english: 'Hebrew', dir: 'rtl' },
  { code: 'sv', name: 'Svenska', english: 'Swedish', dir: 'ltr' },
  { code: 'ro', name: 'Română', english: 'Romanian', dir: 'ltr' },
];

export const RTL_LANGUAGES = new Set<LanguageCode>(['ar', 'fa', 'he']);

export function isRTL(code: LanguageCode): boolean {
  return RTL_LANGUAGES.has(code);
}

export function languageInfo(code: LanguageCode): LanguageInfo {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}