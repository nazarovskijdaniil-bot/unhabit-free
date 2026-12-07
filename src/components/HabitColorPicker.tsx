import { useState } from 'react';
import { Check, Pipette } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import type { HabitColor, HabitColorPreset } from '../types';
import { COLOR_LIST, COLOR_MAP, colorToHex, resolveColor } from '../utils/colors';

interface HabitColorPickerProps {
  value: HabitColor;
  onChange: (color: HabitColor) => void;
}

const HEX_VALUE = /^#[0-9a-f]{6}$/i;

export function HabitColorPicker({ value, onChange }: HabitColorPickerProps) {
  const { t } = useI18n();
  const palette = resolveColor(value);
  const isCustom = !COLOR_LIST.includes(value as HabitColorPreset);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const hexValue = hexDraft ?? palette.bg.toUpperCase();

  function applyHex(next: string) {
    if (HEX_VALUE.test(next)) onChange(next.toLowerCase() as HabitColor);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3" role="group" aria-label={t('Color')}>
        <div className="grid grid-cols-7 gap-2">
          {COLOR_LIST.map((key) => {
            const color = COLOR_MAP[key];
            const selected = value === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setHexDraft(null);
                  onChange(key);
                }}
                aria-label={`${t('Color')} ${color.bg}`}
                aria-pressed={selected}
                title={color.bg}
                className={`relative h-8 w-8 rounded-full transition-transform duration-150 ${
                  selected
                    ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900'
                    : 'ring-1 ring-black/10 hover:scale-105 dark:ring-white/15'
                }`}
                style={{ backgroundColor: color.bg }}
              >
                {selected && (
                  <Check size={13} strokeWidth={3.2} className="absolute inset-0 m-auto" style={{ color: color.text }} />
                )}
              </button>
            );
          })}
        </div>

        <span className="hidden h-6 w-px bg-slate-200 dark:bg-slate-700 sm:block" aria-hidden="true" />

        <label
          className={`relative flex h-8 cursor-pointer items-center gap-2 rounded-full border px-1.5 pe-3 transition ${
            isCustom
              ? 'border-slate-900 ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:border-white dark:ring-white dark:ring-offset-slate-900'
              : 'border-slate-200/80 hover:border-slate-300 dark:border-slate-800/80 dark:hover:border-slate-700'
          } focus-within:border-brand-400 focus-within:shadow-[0_0_0_3px_rgba(163,255,18,0.12)]`}
        >
          <span
            className="flex h-5 w-5 items-center justify-center rounded-full ring-1 ring-black/10 dark:ring-white/20"
            style={{
              background: isCustom
                ? palette.bg
                : 'conic-gradient(from 90deg, #ef4444, #f59e0b, #84cc16, #06b6d4, #6366f1, #ec4899, #ef4444)',
            }}
          >
            {!isCustom && <Pipette size={10} className="text-white drop-shadow" />}
          </span>
          <span className="whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t('Custom color')}
          </span>
          <input
            type="color"
            value={colorToHex(value)}
            onChange={(event) => {
              setHexDraft(null);
              onChange(event.target.value as HabitColor);
            }}
            aria-label={t('Custom color')}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>

      {isCustom && (
        <div className="flex items-center gap-2">
          <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3 transition focus-within:border-brand-400 focus-within:shadow-[0_0_0_3px_rgba(163,255,18,0.12)] dark:border-slate-800/80 dark:bg-slate-900/60">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">HEX</span>
            <input
              value={hexValue}
              onChange={(event) => {
                let next = event.target.value.trim();
                if (next && !next.startsWith('#')) next = `#${next}`;
                setHexDraft(next);
                applyHex(next);
              }}
              onBlur={() => setHexDraft(null)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
              aria-label={t('Custom color')}
              autoComplete="off"
              spellCheck={false}
              maxLength={7}
              className="min-w-0 flex-1 bg-transparent font-mono text-xs uppercase tracking-wide text-slate-700 outline-none dark:text-slate-200"
              style={{ boxShadow: 'none', borderColor: 'transparent' }}
            />
          </div>
          <span
            className="h-7 w-7 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20"
            style={{ backgroundColor: palette.bg }}
            aria-hidden="true"
          />
        </div>
      )}
    </div>
  );
}
