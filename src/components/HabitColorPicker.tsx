import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Pipette } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import type { HabitColor, HabitColorPreset } from '../types';
import {
  COLOR_LIST,
  COLOR_MAP,
  colorToHex,
  hexToHsv,
  hsvToHex,
  resolveColor,
} from '../utils/colors';
import type { Hsv } from '../utils/colors';

interface HabitColorPickerProps {
  value: HabitColor;
  onChange: (color: HabitColor) => void;
}

interface EyeDropperConstructor {
  new (): { open: () => Promise<{ sRGBHex: string }> };
}

const HEX_VALUE = /^#[0-9a-f]{6}$/i;
const NON_HEX = /[^0-9a-f]/gi;
const RECENT_COLORS_KEY = 'bhb-recent-colors';
const MAX_RECENT = 8;
const HUE_GRADIENT =
  'linear-gradient(90deg, #ff0000 0%, #ffff00 16.66%, #00ff00 33.33%, #00ffff 50%, #0000ff 66.66%, #ff00ff 83.33%, #ff0000 100%)';
const RAINBOW =
  'conic-gradient(from -90deg, #ff3b30, #ffcc00, #34c759, #00c7be, #007aff, #5856d6, #af52de, #ff2d55, #ff3b30)';

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Match the breakpoint used by the picker panel: bottom sheet below 640px, popover above. */
function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 639px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(max-width: 639px)');
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

function getEyeDropper(): EyeDropperConstructor | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { EyeDropper?: EyeDropperConstructor }).EyeDropper;
}

function readRecentColors(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_COLORS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is string => typeof entry === 'string' && HEX_VALUE.test(entry))
      .map((entry) => entry.toLowerCase())
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function storeRecentColors(colors: string[]): void {
  try {
    localStorage.setItem(RECENT_COLORS_KEY, JSON.stringify(colors));
  } catch {
    // Private mode or a full quota should never break colour picking.
  }
}

/** Glossy radial highlight that makes flat preset swatches feel tactile. */
function glossySwatch(hex: string): string {
  return `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.42), rgba(255,255,255,0) 58%), ${hex}`;
}

function hexToRgbLabel(hex: string): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`;
}

export function HabitColorPicker({ value, onChange }: HabitColorPickerProps) {
  const { t } = useI18n();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const currentHex = colorToHex(value);
  const palette = resolveColor(value);
  const isPreset = COLOR_LIST.includes(value as HabitColorPreset);
  const isCustom = !isPreset;
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const [panelMaxHeight, setPanelMaxHeight] = useState<number | undefined>(undefined);
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(currentHex));
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>(readRecentColors);
  const [draggingPad, setDraggingPad] = useState(false);
  const [draggingHue, setDraggingHue] = useState(false);
  const lastEmitted = useRef(currentHex);
  const hsvRef = useRef<Hsv>(hsv);
  const supportsEyeDropper = getEyeDropper() !== undefined;

  // Keep the HSV state in sync when the value is changed from outside the studio.
  useEffect(() => {
    if (currentHex === lastEmitted.current) return;
    const next = hexToHsv(currentHex);
    lastEmitted.current = currentHex;
    hsvRef.current = next;
    setHsv(next);
  }, [currentHex]);

  const remember = useCallback((hex: string) => {
    const normalized = hex.toLowerCase();
    if (!HEX_VALUE.test(normalized)) return;
    setRecent((previous) =>
      [normalized, ...previous.filter((entry) => entry !== normalized)].slice(0, MAX_RECENT),
    );
  }, []);

  useEffect(() => {
    storeRecentColors(recent);
  }, [recent]);

  // Close on outside click and Escape, like the date & time picker.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Move focus into the dialog so keyboard and screen-reader users land in the studio.
  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    return () => window.cancelAnimationFrame(frame);
  }, [open, isMobile]);

  // The mobile sheet is modal: lock the app scroll behind it.
  useEffect(() => {
    if (!open || !isMobile) return;
    const main = document.querySelector<HTMLElement>('main.app-scroll');
    const previousBody = document.body.style.overflow;
    const previousMain = main?.style.overflowY ?? '';
    document.body.style.overflow = 'hidden';
    if (main) main.style.overflowY = 'hidden';
    return () => {
      document.body.style.overflow = previousBody;
      if (main) main.style.overflowY = previousMain;
    };
  }, [open, isMobile]);

  // On desktop, keep the popover inside the viewport and flip it above the trigger if needed.
  useLayoutEffect(() => {
    if (!open || isMobile) return;
    function updatePlacement() {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const rect = anchor.getBoundingClientRect();
      const margin = 12;
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const contentHeight = panel.scrollHeight;
      const nextDropUp = spaceBelow < contentHeight && spaceAbove > spaceBelow;
      setDropUp(nextDropUp);
      setPanelMaxHeight(Math.max(260, Math.min(nextDropUp ? spaceAbove : spaceBelow, 560)));
    }
    updatePlacement();
    window.addEventListener('resize', updatePlacement);
    return () => window.removeEventListener('resize', updatePlacement);
  }, [open, isMobile]);

  function commitHsv(next: Hsv) {
    const normalized: Hsv = { h: next.h, s: clamp01(next.s), v: clamp01(next.v) };
    hsvRef.current = normalized;
    setHsv(normalized);
    setHexDraft(null);

    const hex = hsvToHex(normalized);
    if (hex !== lastEmitted.current) {
      lastEmitted.current = hex;
      onChange(hex as HabitColor);
    }
  }

  function applyHex(next: string) {
    if (!HEX_VALUE.test(next)) return;
    commitHsv(hexToHsv(next));
  }

  function selectPreset(key: HabitColorPreset) {
    setHexDraft(null);
    onChange(key);
  }

  function updateFromPointer(clientX: number, clientY: number) {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    commitHsv({
      h: hsvRef.current.h,
      s: (clientX - rect.left) / rect.width,
      v: 1 - (clientY - rect.top) / rect.height,
    });
  }

  function onPadKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 0.1 : 0.02;
    const current = hsvRef.current;
    let s = current.s;
    let v = current.v;
    switch (event.key) {
      case 'ArrowLeft': s -= step; break;
      case 'ArrowRight': s += step; break;
      case 'ArrowUp': v += step; break;
      case 'ArrowDown': v -= step; break;
      default: return;
    }
    event.preventDefault();
    commitHsv({ h: current.h, s, v });
  }

  async function pickFromScreen() {
    const EyeDropper = getEyeDropper();
    if (!EyeDropper) return;
    try {
      const result = await new EyeDropper().open();
      if (!HEX_VALUE.test(result.sRGBHex)) return;
      const hex = result.sRGBHex.toLowerCase();
      applyHex(hex);
      remember(hex);
    } catch {
      // The user cancelled the eyedropper; nothing to restore.
    }
  }

  function closeStudio() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  const hueColor = hsvToHex({ h: hsv.h, s: 1, v: 1 });
  const padThumbColor = hsvToHex(hsv);
  const shades = useMemo(() => {
    const levels = [0.94, 0.82, 0.68, 0.54, 0.42, 0.3, 0.2];
    return levels.map((v) =>
      hsvToHex({ h: hsv.h, s: hsv.s * (0.3 + 0.78 * (1 - v)), v }),
    );
  }, [hsv.h, hsv.s]);

  const panelClass = isMobile
    ? 'picker-panel fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] touch-pan-y overflow-y-auto overflow-x-clip overscroll-contain rounded-t-3xl border border-slate-200/80 bg-white shadow-[0_-24px_80px_-32px_rgba(7,12,8,0.45)] dark:border-slate-800/80 dark:bg-slate-900 dark:shadow-black/70'
    : `picker-panel absolute z-50 w-[36rem] max-w-[calc(100vw-2rem)] overflow-y-auto overflow-x-clip overscroll-contain rounded-2xl border border-slate-200/80 bg-white shadow-[0_28px_70px_-28px_rgba(7,12,8,0.45)] dark:border-slate-800/80 dark:bg-slate-900 dark:shadow-black/70 ${
        dropUp ? 'bottom-full mb-2' : 'top-full mt-2'
      }`;

  const studio = (
    <div
      id={panelId}
      ref={panelRef}
      role="dialog"
      tabIndex={-1}
      aria-label={t('Custom color')}
      aria-modal={isMobile || undefined}
      style={!isMobile && panelMaxHeight ? { maxHeight: panelMaxHeight } : undefined}
      onKeyDown={(event) => {
        // Enter inside a slider would otherwise submit the surrounding form.
        if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
          event.preventDefault();
        }
      }}
      className={`${panelClass} outline-none`}
    >
      {isMobile && (
        <div
          className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-slate-700"
          aria-hidden="true"
        />
      )}

      <div className="p-3 sm:p-4">
        <div className="sm:flex sm:gap-4">
          <div className="min-w-0 flex-1">
        <div
          ref={padRef}
          role="slider"
          tabIndex={0}
          dir="ltr"
          aria-label={t('Saturation & brightness')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(hsv.v * 100)}
          aria-valuetext={`${t('Saturation & brightness')}: ${Math.round(hsv.s * 100)}% · ${Math.round(hsv.v * 100)}%`}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setDraggingPad(true);
            updateFromPointer(event.clientX, event.clientY);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              updateFromPointer(event.clientX, event.clientY);
            }
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            setDraggingPad(false);
            remember(hsvToHex(hsvRef.current));
          }}
          onPointerCancel={() => setDraggingPad(false)}
          onKeyDown={onPadKeyDown}
          onKeyUp={(event) => {
            if (event.key.startsWith('Arrow')) remember(hsvToHex(hsvRef.current));
          }}
          className="relative h-36 w-full cursor-crosshair touch-none select-none rounded-xl ring-1 ring-black/5 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 dark:ring-white/10"
          style={{
            background: `linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0)), ${hueColor}`,
          }}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-transform duration-150 ${
              draggingPad ? 'scale-125' : ''
            }`}
            style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: padThumbColor }}
          />
        </div>

        <div className="relative mt-3 h-7 rounded-lg focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-brand-400/70">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2.5 top-1/2 h-3 -translate-y-1/2 rounded-full ring-1 ring-black/5 dark:ring-white/10"
            style={{ background: HUE_GRADIENT }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-2.5 top-1/2">
            <span
              className={`absolute top-0 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_2px_8px_rgba(0,0,0,0.4)] transition-transform duration-150 ${
                draggingHue ? 'scale-125' : ''
              }`}
              style={{ left: `${(hsv.h / 360) * 100}%`, backgroundColor: hueColor }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={360}
            step={1}
            value={Math.round(hsv.h)}
            onChange={(event) => commitHsv({ ...hsvRef.current, h: Number(event.target.value) })}
            onPointerDown={() => setDraggingHue(true)}
            onPointerUp={() => {
              setDraggingHue(false);
              remember(hsvToHex(hsvRef.current));
            }}
            onPointerCancel={() => setDraggingHue(false)}
            onKeyUp={(event) => {
              if (event.key.startsWith('Arrow') || event.key === 'Home' || event.key === 'End') {
                remember(hsvToHex(hsvRef.current));
              }
            }}
            aria-label={t('Hue')}
            dir="ltr"
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0"
          />
        </div>
          </div>

          <div className="mt-3 min-w-0 sm:mt-0 sm:flex sm:w-60 sm:shrink-0 sm:flex-col sm:justify-between">
        <div className="flex items-center gap-2">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-black/10 dark:ring-white/15"
            style={{ backgroundColor: palette.bg, color: palette.text }}
            aria-hidden="true"
          >
            <span className="text-sm font-bold tracking-tight">Aa</span>
          </span>
          <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3 transition focus-within:border-brand-400 focus-within:shadow-[0_0_0_3px_rgba(163,255,18,0.12)] dark:border-slate-800/80 dark:bg-slate-950/40">
            <span className="font-mono text-sm text-slate-400" aria-hidden="true">#</span>
            <input
              value={hexDraft ?? currentHex.slice(1).toUpperCase()}
              onChange={(event) => {
                const next = event.target.value.replace(NON_HEX, '').slice(0, 6).toUpperCase();
                setHexDraft(next);
                if (next.length === 6) {
                  const hex = `#${next.toLowerCase()}`;
                  commitHsv(hexToHsv(hex));
                  remember(hex);
                }
              }}
              onBlur={() => setHexDraft(null)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
              aria-label={t('Hex value')}
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              maxLength={6}
              dir="ltr"
              className="min-w-0 flex-1 bg-transparent font-mono text-sm uppercase tracking-[0.08em] text-slate-700 outline-none dark:text-slate-200"
              style={{ boxShadow: 'none', borderColor: 'transparent' }}
            />
          </div>
          {supportsEyeDropper && (
            <button
              type="button"
              onClick={pickFromScreen}
              aria-label={t('Eyedropper')}
              title={t('Eyedropper')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-500 transition hover:border-brand-400/60 hover:text-slate-900 active:scale-95 dark:border-slate-800/80 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:text-white"
            >
              <Pipette size={16} />
            </button>
          )}
        </div>

        <div className="mt-3.5">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            {t('Shades')}
          </div>
          <div className="flex gap-1.5" role="group" aria-label={t('Shades')}>
            {shades.map((hex) => {
              const selected = currentHex === hex;
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    applyHex(hex);
                    remember(hex);
                  }}
                  aria-label={hex.toUpperCase()}
                  aria-pressed={selected}
                  title={hex.toUpperCase()}
                  className={`h-7 flex-1 rounded-lg transition duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${
                    selected
                      ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900'
                      : 'ring-1 ring-black/10 dark:ring-white/15'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        </div>

        {recent.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              {t('Recent colors')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('Recent colors')}>
              {recent.map((hex) => {
                const selected = currentHex === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      applyHex(hex);
                      remember(hex);
                    }}
                    aria-label={hex.toUpperCase()}
                    aria-pressed={selected}
                    title={hex.toUpperCase()}
                    className={`h-6 w-6 rounded-full transition duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${
                      selected
                        ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900'
                        : 'ring-1 ring-black/10 dark:ring-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          </div>
        )}
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-slate-200/70 bg-white px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] dark:border-slate-800/70 dark:bg-slate-900 sm:px-4 sm:py-1.5">
        <span className="truncate font-mono text-[10px] uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
          {hexToRgbLabel(currentHex)}
        </span>
        <button
          type="button"
          onClick={closeStudio}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <Check size={12} strokeWidth={2.8} />
          {t('Done')}
        </button>
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className="relative">
      <div ref={anchorRef} className="flex flex-wrap items-center gap-3">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="group" aria-label={t('Color')}>
          {COLOR_LIST.map((key) => {
            const color = COLOR_MAP[key];
            const selected = value === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectPreset(key)}
                aria-label={`${t('Color')} ${color.bg.toUpperCase()}`}
                aria-pressed={selected}
                title={color.bg.toUpperCase()}
                className={`relative h-8 w-8 rounded-full transition duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 sm:h-9 sm:w-9 ${
                  selected
                    ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 ring-offset-slate-50 dark:ring-white dark:ring-offset-slate-950'
                    : 'ring-1 ring-black/10 hover:scale-110 hover:ring-black/25 dark:ring-white/15 dark:hover:ring-white/30'
                }`}
                style={{ background: glossySwatch(color.bg) }}
              >
                {selected && (
                  <Check
                    size={14}
                    strokeWidth={3.4}
                    className="absolute inset-0 m-auto drop-shadow-sm"
                    style={{ color: color.text }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <span className="hidden h-7 w-px bg-slate-200 dark:bg-slate-800 sm:block" aria-hidden="true" />

        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((previous) => !previous)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={panelId}
          className={`group flex h-9 items-center gap-2 rounded-full border px-1.5 pe-2.5 text-xs font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${
            open
              ? 'border-brand-400/70 bg-brand-400/10 text-slate-900 shadow-[0_0_0_3px_rgba(163,255,18,0.12)] dark:text-white'
              : 'border-slate-200/80 bg-white/60 text-slate-600 hover:border-brand-400/50 hover:text-slate-900 dark:border-slate-800/80 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:text-white'
          }`}
          style={isCustom && !open ? { boxShadow: `0 0 0 3px ${palette.soft}` } : undefined}
        >
          <span className="rounded-full p-[2px]" style={{ background: RAINBOW }} aria-hidden="true">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white dark:bg-slate-900">
              {isCustom ? (
                <span
                  className="flex h-full w-full items-center justify-center rounded-full"
                  style={{ backgroundColor: palette.bg, color: palette.text }}
                >
                  <Check size={10} strokeWidth={3.6} />
                </span>
              ) : (
                <Pipette size={10} className="text-slate-500 dark:text-slate-300" />
              )}
            </span>
          </span>
          <span className="whitespace-nowrap">{t('Custom color')}</span>
          {isCustom && (
            <span className="font-mono text-[10px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
              {currentHex.toUpperCase()}
            </span>
          )}
          <ChevronDown
            size={14}
            className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open &&
        (isMobile
          ? createPortal(
              <>
                <div
                  className="picker-backdrop fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px]"
                  aria-hidden="true"
                  onClick={() => setOpen(false)}
                />
                {studio}
              </>,
              document.body,
            )
          : studio)}
    </div>
  );
}
