import type { HabitColor, HabitColorPreset } from '../types';

export interface HabitPalette {
  bg: string;
  text: string;
  ring: string;
  soft: string;
}

/** Hue in degrees (0–360), saturation and value in the 0–1 range. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

export const COLOR_MAP: Record<HabitColorPreset, HabitPalette> = {
  red: { bg: '#ef4444', text: '#fff', ring: '#ef4444', soft: 'rgba(239,68,68,0.15)' },
  orange: { bg: '#f97316', text: '#fff', ring: '#f97316', soft: 'rgba(249,115,22,0.15)' },
  amber: { bg: '#f59e0b', text: '#fff', ring: '#f59e0b', soft: 'rgba(245,158,11,0.15)' },
  yellow: { bg: '#eab308', text: '#1f2937', ring: '#eab308', soft: 'rgba(234,179,8,0.15)' },
  lime: { bg: '#84cc16', text: '#1f2937', ring: '#84cc16', soft: 'rgba(132,204,22,0.15)' },
  green: { bg: '#22c55e', text: '#fff', ring: '#22c55e', soft: 'rgba(34,197,94,0.15)' },
  teal: { bg: '#14b8a6', text: '#fff', ring: '#14b8a6', soft: 'rgba(20,184,166,0.15)' },
  cyan: { bg: '#06b6d4', text: '#fff', ring: '#06b6d4', soft: 'rgba(6,182,212,0.15)' },
  blue: { bg: '#3b82f6', text: '#fff', ring: '#3b82f6', soft: 'rgba(59,130,246,0.15)' },
  indigo: { bg: '#6366f1', text: '#fff', ring: '#6366f1', soft: 'rgba(99,102,241,0.15)' },
  violet: { bg: '#8b5cf6', text: '#fff', ring: '#8b5cf6', soft: 'rgba(139,92,246,0.15)' },
  pink: { bg: '#ec4899', text: '#fff', ring: '#ec4899', soft: 'rgba(236,72,153,0.15)' },
  rose: { bg: '#f43f5e', text: '#fff', ring: '#f43f5e', soft: 'rgba(244,63,94,0.15)' },
  slate: { bg: '#64748b', text: '#fff', ring: '#64748b', soft: 'rgba(100,116,139,0.15)' },
};

export const COLOR_LIST: HabitColorPreset[] = Object.keys(COLOR_MAP) as HabitColorPreset[];

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function parseHex(input: string): { r: number; g: number; b: number } | null {
  if (!HEX_COLOR.test(input)) return null;
  let hex = input.slice(1);
  if (hex.length === 3) hex = hex.split('').map((part) => part + part).join('');
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function toLinear(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Resolve any stored colour (preset key or custom hex) to a usable palette. */
export function resolveColor(color: HabitColor | string): HabitPalette {
  const key = String(color).toLowerCase();
  if (key in COLOR_MAP) return COLOR_MAP[key as HabitColorPreset];

  const rgb = parseHex(key);
  if (!rgb) return COLOR_MAP.lime;

  const hex = `#${[rgb.r, rgb.g, rgb.b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
  const luminance = 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);

  return {
    bg: hex,
    text: luminance > 0.46 ? '#1f2937' : '#fff',
    ring: hex,
    soft: `rgba(${rgb.r},${rgb.g},${rgb.b},0.15)`,
  };
}

/** Convert any colour value into a lowercase 7-character hex string. */
export function colorToHex(color: HabitColor | string): string {
  return resolveColor(color).bg.toLowerCase();
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Parse a hex colour into HSV (h in degrees, s/v in 0–1). */
export function hexToHsv(input: string): Hsv {
  const rgb = parseHex(input);
  if (!rgb) return { h: 0, s: 0, v: 0 };

  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);

  let h = 0;
  if (delta > 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

/** Build a hex colour from HSV (h in degrees, s/v in 0–1). */
export function hsvToHex({ h, s, v }: Hsv): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp01(s);
  const val = clamp01(v);
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let rgb: [number, number, number];
  if (hue < 60) rgb = [c, x, 0];
  else if (hue < 120) rgb = [x, c, 0];
  else if (hue < 180) rgb = [0, c, x];
  else if (hue < 240) rgb = [0, x, c];
  else if (hue < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];

  return `#${rgb
    .map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, '0'))
    .join('')}`;
}
