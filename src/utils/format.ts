import { format } from 'date-fns';
import type { Locale } from 'date-fns';
import {
  enUS, ru, es, pt, de, fr, it, nl, pl, uk, tr, ar, hi, id, vi, th,
  ja, ko, zhCN, zhTW, faIR, he, sv, ro,
} from 'date-fns/locale';

const DATE_LOCALES: Record<string, Locale> = {
  en: enUS, ru, es, pt, de, fr, it, nl, pl, uk, tr, ar, hi, id, vi, th,
  ja, ko, zh: zhCN, 'zh-TW': zhTW, fa: faIR, he, sv, ro,
};

export function formatDuration(ms: number): { years: number; days: number; hours: number; minutes: number; seconds: number } {
  if (ms < 0) ms = 0;
  const totalSeconds = Math.floor(ms / 1000);
  const years = Math.floor(totalSeconds / (365 * 24 * 3600));
  const remAfterYears = totalSeconds - years * 365 * 24 * 3600;
  const days = Math.floor(remAfterYears / (24 * 3600));
  const remAfterDays = remAfterYears - days * 24 * 3600;
  const hours = Math.floor(remAfterDays / 3600);
  const minutes = Math.floor((remAfterDays % 3600) / 60);
  const seconds = remAfterDays % 60;
  return { years, days, hours, minutes, seconds };
}

export function pad(n: number): string { return String(n).padStart(2, '0'); }

/** Compact human duration, e.g. "5d 3h" or "2h 14m" or "34m". */
export function formatCompact(ms: number): string {
  if (ms <= 0) return '0m';
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatDate(ts: number, lang: string = 'en'): string {
  return format(new Date(ts), 'dd.MM.yyyy HH:mm', { locale: DATE_LOCALES[lang] ?? enUS });
}

/** Format a timestamp for <input type="datetime-local"> in local time. */
export function toLocalDateTimeInput(ts: number = Date.now()): string {
  const d = new Date(ts);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}