import { describe, expect, it } from 'vitest';
import { colorToHex, hexToHsv, hsvToHex, resolveColor } from '../utils/colors';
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

  it('converts colours between hex and HSV', () => {
    expect(hsvToHex({ h: 0, s: 1, v: 1 })).toBe('#ff0000');
    expect(hsvToHex({ h: 120, s: 1, v: 1 })).toBe('#00ff00');
    expect(hsvToHex({ h: 240, s: 1, v: 1 })).toBe('#0000ff');
    expect(hsvToHex({ h: 0, s: 0, v: 1 })).toBe('#ffffff');
    expect(hsvToHex({ h: 300, s: 0, v: 0 })).toBe('#000000');
    expect(hexToHsv('#84cc16')).toMatchObject({ h: expect.closeTo(83.74, 1), s: expect.closeTo(0.892, 2), v: expect.closeTo(0.8, 2) });
    for (const hex of ['#84cc16', '#ff8800', '#0f172a', '#ffffff', '#000000']) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });
});
