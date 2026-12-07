import type { HabitIcon } from '../types';

export const ICON_EMOJI: Record<HabitIcon, string> = {
  cigarette: '🚬',
  wine: '🍷',
  coffee: '☕',
  gamepad: '🎮',
  smartphone: '📱',
  candy: '🍬',
  dice: '🎲',
  tv: '📺',
  pill: '💊',
  shopping: '🛍️',
  chat: '💬',
  heart: '❤️',
  brain: '🧠',
  bolt: '⚡',
};

/** Limit user input to a small number of grapheme clusters (emoji-safe). */
export function normalizeSymbol(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    const Segmenter = (Intl as any).Segmenter;
    if (Segmenter) {
      const segmenter = new Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(segmenter.segment(trimmed), (s: any) => s.segment).slice(0, 4).join('');
    }
  } catch {
    // fall through
  }
  return Array.from(trimmed).slice(0, 4).join('');
}

/** Resolve the glyph shown next to a habit name. */
export function habitSymbol(habit: { symbol?: string; icon?: HabitIcon; name: string }): string {
  const custom = habit.symbol?.trim();
  if (custom) return custom;
  if (habit.icon && ICON_EMOJI[habit.icon]) return ICON_EMOJI[habit.icon];
  return habit.name.charAt(0).toUpperCase();
}

/** Pick a font size that keeps multi-character symbols inside the icon tile. */
export function symbolTextClass(symbol: string, large = false): string {
  const length = Array.from(symbol).length;
  if (length <= 1) return large ? 'text-2xl' : 'text-xl';
  if (length === 2) return large ? 'text-xl' : 'text-base';
  if (length === 3) return large ? 'text-base' : 'text-sm';
  return large ? 'text-sm' : 'text-xs';
}