import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  set,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import { getDateLocale, pad } from '../utils/format';

interface DateTimePickerProps {
  value: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
}

const dayKey = (date: Date) => format(date, 'yyyy-MM-dd');

export function DateTimePicker({ value, onChange, ariaLabel }: DateTimePickerProps) {
  const { t, language, isRTL } = useI18n();
  const locale = getDateLocale(language);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [viewDate, setViewDate] = useState(() => startOfMonth(value));
  const [focusedDay, setFocusedDay] = useState(() => new Date(value));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dayRefs = useRef(new Map<string, HTMLButtonElement>());
  const [dropUp, setDropUp] = useState(false);
  const [panelMaxHeight, setPanelMaxHeight] = useState<number | undefined>(undefined);
  const draftDate = new Date(draft);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewDate), { locale });
    return eachDayOfInterval({ start, end: addDays(start, 41) });
  }, [viewDate, locale]);

  const weekDays = days.slice(0, 7);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      dayRefs.current.get(dayKey(focusedDay))?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, focusedDay]);

  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia('(max-width: 639px)');
    const main = document.querySelector<HTMLElement>('main.app-scroll');
    const previousBody = document.body.style.overflow;
    const previousMain = main?.style.overflowY ?? '';
    const sync = () => {
      if (query.matches) {
        document.body.style.overflow = 'hidden';
        if (main) main.style.overflowY = 'hidden';
      } else {
        document.body.style.overflow = previousBody;
        if (main) main.style.overflowY = previousMain;
      }
    };
    sync();
    query.addEventListener('change', sync);
    return () => {
      query.removeEventListener('change', sync);
      document.body.style.overflow = previousBody;
      if (main) main.style.overflowY = previousMain;
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    function updatePlacement() {
      if (window.innerWidth < 640) {
        setDropUp(false);
        setPanelMaxHeight(undefined);
        return;
      }
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;
      const rect = trigger.getBoundingClientRect();
      const margin = 12;
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const contentHeight = panel.scrollHeight;
      const nextDropUp = spaceBelow < contentHeight && spaceAbove > spaceBelow;
      setDropUp(nextDropUp);
      setPanelMaxHeight(Math.max(200, Math.min(nextDropUp ? spaceAbove : spaceBelow, 640)));
    }
    updatePlacement();
    window.addEventListener('resize', updatePlacement);
    return () => window.removeEventListener('resize', updatePlacement);
  }, [open]);

  function openPicker() {
    const date = new Date(value);
    setDraft(value);
    setViewDate(startOfMonth(date));
    setFocusedDay(date);
    setOpen(true);
  }

  function close() {
    setOpen(false);
  }

  function cancel() {
    close();
    triggerRef.current?.focus();
  }

  function commit() {
    onChange(draft);
    close();
    triggerRef.current?.focus();
  }

  function changeTime(part: 'hours' | 'minutes', next: number) {
    const date = new Date(draft);
    if (part === 'hours') date.setHours(next);
    else date.setMinutes(next);
    setDraft(date.getTime());
  }

  function selectDay(day: Date) {
    const next = set(draftDate, {
      year: day.getFullYear(),
      month: day.getMonth(),
      date: day.getDate(),
    });
    setDraft(next.getTime());
    setFocusedDay(day);
    if (!isSameMonth(day, viewDate)) setViewDate(startOfMonth(day));
  }

  function goToToday() {
    const now = new Date();
    setDraft(set(draftDate, { year: now.getFullYear(), month: now.getMonth(), date: now.getDate() }).getTime());
    setViewDate(startOfMonth(now));
    setFocusedDay(now);
  }

  function goToNow() {
    const now = new Date();
    setDraft(now.getTime());
    setViewDate(startOfMonth(now));
    setFocusedDay(now);
  }

  function moveFocus(day: Date) {
    setFocusedDay(day);
    if (!isSameMonth(day, viewDate)) setViewDate(startOfMonth(day));
  }

  function onDayKeyDown(event: React.KeyboardEvent, day: Date) {
    const direction = isRTL ? -1 : 1;
    let next: Date | null = null;
    switch (event.key) {
      case 'ArrowLeft': next = addDays(day, -direction); break;
      case 'ArrowRight': next = addDays(day, direction); break;
      case 'ArrowUp': next = addDays(day, -7); break;
      case 'ArrowDown': next = addDays(day, 7); break;
      case 'PageUp': next = addMonths(day, -1); break;
      case 'PageDown': next = addMonths(day, 1); break;
      case 'Home': next = startOfWeek(day, { locale }); break;
      case 'End': next = addDays(startOfWeek(day, { locale }), 6); break;
      default: return;
    }
    event.preventDefault();
    moveFocus(next);
  }

  const dateLabel = format(value, 'PP', { locale });
  const timeLabel = format(value, 'HH:mm');
  const draftSummary = `${format(draftDate, 'EEE, d MMM', { locale })} · ${pad(draftDate.getHours())}:${pad(draftDate.getMinutes())}`;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : openPicker())}
        aria-label={ariaLabel ?? t('Date & time')}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`w-full flex items-center gap-3 px-2 py-1.5 rounded-xl border bg-white/80 dark:bg-slate-900/60 text-start transition ${
          open
            ? 'border-brand-400 ring-2 ring-brand-400/20'
            : 'border-slate-200/80 dark:border-slate-800/80 hover:border-brand-400/50'
        }`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-400/15 text-brand-700 dark:text-brand-300">
          <CalendarDays size={17} />
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium text-slate-900 dark:text-white">
          <span className="block truncate">{dateLabel}</span>
        </span>
        <span className="shrink-0 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 px-2 py-1 text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
          {timeLabel}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <>
          <div className="picker-backdrop fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] sm:hidden" aria-hidden="true" onClick={close} />
          <div
            ref={panelRef}
            role="dialog"
            aria-label={ariaLabel ?? t('Date & time')}
            style={panelMaxHeight ? { maxHeight: panelMaxHeight } : undefined}
            className={`picker-panel fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] touch-pan-y overflow-y-auto overflow-x-clip overscroll-contain rounded-t-3xl border border-slate-200/80 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-24px_80px_-32px_rgba(7,12,8,0.45)] dark:border-slate-800/80 dark:bg-slate-900 dark:shadow-black/70 sm:absolute sm:inset-x-auto sm:w-[30rem] sm:max-h-[calc(100vh-2rem)] sm:rounded-2xl sm:pb-0 sm:shadow-[0_28px_70px_-28px_rgba(7,12,8,0.45)] ${
              dropUp ? 'sm:top-auto sm:bottom-full sm:mb-2' : 'sm:top-full sm:bottom-auto sm:mt-2'
            }`}
          >
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
            <div className="sm:flex">
            <div className="p-4 sm:w-[18rem] sm:shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[15px] font-semibold tracking-tight first-letter:uppercase">
                  {format(viewDate, 'LLLL yyyy', { locale })}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={goToToday}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-400/10 dark:text-brand-300"
                  >
                    {t('Today')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewDate(subMonths(viewDate, 1))}
                    aria-label={t('Previous month')}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:border-slate-800/80 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <ChevronLeft size={15} className={isRTL ? 'rotate-180' : ''} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewDate(addMonths(viewDate, 1))}
                    aria-label={t('Next month')}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:border-slate-800/80 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <ChevronRight size={15} className={isRTL ? 'rotate-180' : ''} />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-7" aria-hidden="true">
                {weekDays.map((day) => (
                  <div key={dayKey(day)} className="flex h-7 items-center justify-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {format(day, 'EEEEEE', { locale })}
                  </div>
                ))}
              </div>

              <div className="mt-0.5 grid grid-cols-7 gap-y-0.5">
                {days.map((day) => {
                  const selected = isSameDay(day, draftDate);
                  const muted = !isSameMonth(day, viewDate);
                  const today = isToday(day);
                  return (
                    <button
                      key={dayKey(day)}
                      ref={(element) => {
                        if (element) dayRefs.current.set(dayKey(day), element);
                        else dayRefs.current.delete(dayKey(day));
                      }}
                      type="button"
                      tabIndex={isSameDay(day, focusedDay) ? 0 : -1}
                      onClick={() => selectDay(day)}
                      onFocus={() => setFocusedDay(day)}
                      onKeyDown={(event) => onDayKeyDown(event, day)}
                      aria-label={format(day, 'PPPP', { locale })}
                      aria-pressed={selected}
                      className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-sm tabular-nums transition ${
                        selected
                          ? 'bg-brand-400 font-bold text-slate-950 shadow-[0_8px_20px_-8px_rgba(163,255,18,0.9)]'
                          : muted
                            ? 'text-slate-300 hover:bg-slate-100 dark:text-slate-600 dark:hover:bg-slate-800'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                      } ${today && !selected ? 'font-semibold text-brand-700 dark:text-brand-300' : ''}`}
                    >
                      {format(day, 'd')}
                      {today && !selected && (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-200/70 px-4 py-3.5 dark:border-slate-800/70 sm:flex sm:min-w-0 sm:flex-col sm:justify-center sm:border-t-0 sm:border-s sm:px-3.5 sm:py-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  <Clock3 size={13} />
                  {t('Time')}
                </span>
                <button
                  type="button"
                  onClick={goToNow}
                  className="rounded-lg bg-brand-400/10 px-2 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-400/20 dark:text-brand-300"
                >
                  {t('Now')}
                </button>
              </div>
              <div className="flex flex-col items-center rounded-2xl border border-slate-200/60 bg-slate-50/80 px-4 py-2.5 dark:border-slate-800/60 dark:bg-slate-950/40 sm:px-3">
                <div className="mb-1 flex items-center justify-center gap-1.5 text-center">
                  <span className="w-14 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">{t('Hours')}</span>
                  <span className="w-3" />
                  <span className="w-14 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">{t('Minutes')}</span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <TimeWheel label={t('Hours')} value={draftDate.getHours()} max={23} onChange={(next) => changeTime('hours', next)} />
                  <span className="w-3 text-center text-xl font-semibold text-slate-300 dark:text-slate-600">:</span>
                  <TimeWheel label={t('Minutes')} value={draftDate.getMinutes()} max={59} onChange={(next) => changeTime('minutes', next)} />
                </div>
              </div>
            </div>
            </div>

            <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t border-slate-200/70 bg-white/95 px-4 py-3 backdrop-blur-sm dark:border-slate-800/70 dark:bg-slate-900/95 sm:flex-row sm:items-center sm:justify-between">
              <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">{draftSummary}</span>
              <div className="flex gap-2">
                <button type="button" onClick={cancel} className="btn-secondary flex-1 px-3 py-2 text-xs sm:flex-none">
                  {t('Cancel')}
                </button>
                <button type="button" onClick={commit} className="btn-primary flex-1 px-3.5 py-2 text-xs sm:flex-none">
                  <Check size={14} strokeWidth={2.5} />
                  {t('Done')}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const WHEEL_ITEM_HEIGHT = 30;

function TimeWheel({ value, max, label, onChange }: { value: number; max: number; label: string; onChange: (value: number) => void }) {
  const listId = useId();
  const values = useMemo(() => Array.from({ length: max + 1 }, (_, index) => index), [max]);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(false);
  const [active, setActive] = useState(value);
  const [scrolling, setScrolling] = useState(false);

  function clamp(next: number) {
    return Math.min(max, Math.max(0, next));
  }

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (container) container.scrollTop = value * WHEEL_ITEM_HEIGHT;
    // Position the wheel instantly on open; subsequent value changes animate below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const container = containerRef.current;
    if (!container) return;
    setActive(value);
    container.scrollTo({ top: value * WHEEL_ITEM_HEIGHT, behavior: 'smooth' });
  }, [value]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  function finishScroll() {
    const container = containerRef.current;
    if (!container) return;
    const next = clamp(Math.round(container.scrollTop / WHEEL_ITEM_HEIGHT));
    setScrolling(false);
    setActive(next);
    if (Math.abs(container.scrollTop - next * WHEEL_ITEM_HEIGHT) > 1) {
      container.scrollTo({ top: next * WHEEL_ITEM_HEIGHT, behavior: 'smooth' });
    }
    if (next !== value) onChange(next);
    timerRef.current = null;
  }

  function handleScroll() {
    const container = containerRef.current;
    if (!container) return;
    if (container.scrollLeft !== 0) container.scrollLeft = 0;
    setScrolling(true);
    setActive(clamp(Math.round(container.scrollTop / WHEEL_ITEM_HEIGHT)));
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(finishScroll, 140);
  }

  function select(next: number) {
    const target = clamp(next);
    setActive(target);
    containerRef.current?.scrollTo({ top: target * WHEEL_ITEM_HEIGHT, behavior: 'smooth' });
    onChange(target);
  }

  return (
    <div
      className={`relative h-[150px] w-14 origin-center transition-transform duration-200 ease-out ${
        scrolling ? 'scale-[1.06] drop-shadow-[0_0_16px_rgba(163,255,18,0.22)]' : 'scale-100'
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-[60px] h-[30px] rounded-xl border transition-colors duration-200 ${
          scrolling
            ? 'border-brand-400/60 bg-brand-400/15 shadow-[inset_0_0_18px_rgba(163,255,18,0.14)]'
            : 'border-slate-200/70 bg-white/55 dark:border-slate-700/70 dark:bg-white/5'
        }`}
      />
      <div
        ref={containerRef}
        role="listbox"
        tabIndex={0}
        aria-label={label}
        aria-activedescendant={`${listId}-${active}`}
        onScroll={handleScroll}
        onKeyDown={(event) => {
          let next: number | null = null;
          switch (event.key) {
            case 'ArrowUp': next = active - 1; break;
            case 'ArrowDown': next = active + 1; break;
            case 'PageUp': next = active - 5; break;
            case 'PageDown': next = active + 5; break;
            case 'Home': next = 0; break;
            case 'End': next = max; break;
            default: return;
          }
          event.preventDefault();
          select(next);
        }}
        className="time-wheel relative h-[150px] w-full snap-y snap-mandatory overflow-y-auto overflow-x-clip overscroll-contain rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60"
      >
        <div className="h-[60px]" aria-hidden="true" />
        {values.map((index) => {
          const distance = Math.abs(index - active);
          const selected = index === active;
          return (
            <div
              key={index}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={selected}
              onClick={() => select(index)}
              className={`flex h-[30px] cursor-pointer snap-center items-center justify-center text-2xl font-semibold leading-none tabular-nums transition-[opacity,color] duration-150 ${
                selected ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
              }`}
              style={{ opacity: Math.max(0.16, 1 - distance * 0.3) }}
            >
              <span
                className="inline-block transition-transform duration-150"
                style={{ transform: `scale(${selected ? 1.16 : Math.max(0.82, 1 - distance * 0.05)})` }}
              >
                {pad(index)}
              </span>
            </div>
          );
        })}
        <div className="h-[60px]" aria-hidden="true" />
      </div>
    </div>
  );
}
