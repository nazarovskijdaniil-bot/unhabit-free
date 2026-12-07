import { describe, expect, it } from 'vitest';
import { colorToHex, resolveColor } from '../utils/colors';
import { normalizeSymbol, symbolLength } from '../utils/habitSymbol';

describe('habit presentation helpers', () => {
  it('allows three text characters or exactly one emoji', () => {
    expect(normalizeSymbol('abcd')).toBe('abc');
    expect(normalizeSymbol('🔥🔥')).toBe('🔥');
    expect(normalizeSymbol('A🔥')).toBe('🔥');
    expect(normalizeSymbol('🇷🇺')).toBe('🇷🇺');
    expect(normalizeSymbol('👨‍👩‍👧‍👦')).toBe('👨‍👩‍👧‍👦');
    expect(symbolLength('👨‍👩‍👧‍👦')).toBe(1);
  });

  it('resolves preset and custom colours', () => {
    expect(resolveColor('lime').bg).toBe('#84cc16');
    expect(resolveColor('lime').text).toBe('#1f2937');
    expect(resolveColor('#FF8800').bg).toBe('#ff8800');
    expect(resolveColor('#FF8800').text).toBe('#fff');
    expect(resolveColor('#ffffff').text).toBe('#1f2937');
    expect(resolveColor('not-a-colour').bg).toBe('#84cc16');
    expect(colorToHex('blue')).toBe('#3b82f6');
  });
});
