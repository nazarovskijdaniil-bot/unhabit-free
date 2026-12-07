import type { HabitColor, HabitColorPreset } from '../types';

export interface HabitPalette {
  bg: string;
  text: string;
  ring: string;
  soft: string;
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

/** Convert any colour value into a 7-character hex string for <input type="color">. */
export function colorToHex(color: HabitColor | string): string {
  return resolveColor(color).bg.toLowerCase();
}
