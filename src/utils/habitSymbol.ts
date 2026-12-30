import type { HabitIcon } from '../types';

export const ICON_EMOJI: Record<HabitIcon, string> = {
  brand: '🌳',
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

const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u;

function isEmoji(grapheme: string): boolean {
  return EMOJI.test(grapheme) || grapheme.includes('\u20e3');
}

function graphemes(input: string): string[] {
  if (!input) return [];
  try {
    const Segmenter = (Intl as unknown as { Segmenter?: new (locale?: string, options?: { granularity: string }) => { segment: (value: string) => Iterable<{ segment: string }> } }).Segmenter;
    if (Segmenter) {
      const segmenter = new Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(segmenter.segment(input), (part) => part.segment);
    }
  } catch {
    // Fall back to code points in older runtimes.
  }
  return Array.from(input);
}

/**
 * Icon input accepts up to three text characters, or exactly one emoji.
 * A multi-codepoint emoji (flags, ZWJ families, skin tones) counts as one.
 */
export function normalizeSymbol(input: string): string {
  const parts = graphemes(input.trim());
  if (parts.length === 0) return '';
  const emoji = parts.find(isEmoji);
  if (emoji) return emoji;
  return parts.slice(0, 3).join('');
}

/** Grapheme-aware length used for sizing and limits. */
export function symbolLength(symbol: string): number {
  return graphemes(symbol).length;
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
  const length = symbolLength(symbol);
  if (length <= 1) return `glyph-shadow ${large ? 'text-2xl' : 'text-xl'}`;
  if (length === 2) return `glyph-shadow ${large ? 'text-xl' : 'text-base'}`;
  if (length === 3) return `glyph-shadow ${large ? 'text-base' : 'text-sm'}`;
  return `glyph-shadow ${large ? 'text-sm' : 'text-xs'}`;
}
