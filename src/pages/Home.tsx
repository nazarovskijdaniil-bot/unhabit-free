import { useState, useMemo, useEffect, useRef } from 'react';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Check, Plus, Search } from 'lucide-react';
import { resolveColor } from '../utils/colors';
import { formatDuration, formatCompact } from '../utils/format';
import { HabitTimer } from '../components/HabitTimer';
import { HabitGlyph } from '../components/HabitGlyph';
import { goalService } from '../services/goalService';

export function Home() {
  const { t } = useI18n();
  const habits = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const events = useDexieQuery(() => db.events.toArray(), []) ?? [];
  const sortedHabits = useMemo(() => [...habits].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [habits]);

  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'order' | 'name' | 'streak'>('order');
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  const sortOptions = [
    { value: 'order', label: t('Custom order') },
    { value: 'name', label: t('Name') },
    { value: 'streak', label: t('Streak') },
  ] as const;

  useEffect(() => {
    if (!sortOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!sortRef.current?.contains(event.target as Node)) setSortOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSortOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [sortOpen]);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const active = sortedHabits.filter((h) => !h.archived);
  const filtered = useMemo(() => {
    let list = active.filter((h) => h.name.toLowerCase().includes(q.toLowerCase()));
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'streak') list = [...list].sort((a, b) => a.startDate - b.startDate);
    return list;
  }, [active, q, sort]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <h1 className="font-brand text-2xl font-semibold tracking-tight">{t('My Habits')}</h1>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-brand-100/70 dark:bg-brand-400/10 text-brand-800 dark:text-brand-300">{active.length}</span>
        </div>
        <Link
          to="/new"
          aria-label={t('New Habit')}
          title={t('New Habit')}
          className="lg:hidden inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-400 text-slate-950 shadow-[0_12px_28px_-14px_rgba(163,255,18,0.9)] ring-1 ring-brand-500/25 transition hover:bg-brand-300 active:scale-95"
        >
          <Plus size={20} strokeWidth={2.6} />
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input aria-label={t('Search habits')} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search habits...')} className="w-full ps-9 pe-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 text-sm outline-none" />
        </div>
        <div ref={sortRef} className="relative shrink-0">
          <button
            type="button"
            aria-label={t('Sort habits')}
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            title={`${t('Sort habits')}: ${sortOptions.find((option) => option.value === sort)?.label}`}
            onClick={() => setSortOpen((open) => !open)}
            className={`relative inline-flex h-[42px] w-[42px] items-center justify-center rounded-2xl border text-slate-600 transition dark:text-slate-300 ${
              sortOpen
                ? 'border-brand-400/60 bg-brand-400/10 text-brand-800 dark:text-brand-300'
                : 'border-slate-200/80 bg-white/80 hover:bg-white dark:border-slate-800/80 dark:bg-slate-900/70 dark:hover:bg-slate-900'
            }`}
          >
            <ArrowUpDown size={18} />
            {sort !== 'order' && (
              <span className="absolute end-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-500" />
            )}
          </button>
          {sortOpen && (
            <div
              role="menu"
              aria-label={t('Sort habits')}
              className="absolute end-0 top-full z-30 mt-2 min-w-[11rem] rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.45)] backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/95"
            >
              {sortOptions.map((option) => {
                const selected = option.value === sort;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    onClick={() => {
                      setSort(option.value);
                      setSortOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition ${
                      selected
                        ? 'bg-brand-400/15 font-semibold text-brand-800 dark:text-brand-300'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {option.label}
                    {selected && <Check size={15} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <img src={`${import.meta.env.BASE_URL}brand-icon.png`} alt="" className="w-20 h-20 mx-auto mb-4 rounded-2xl object-cover ring-1 ring-brand-400/25 opacity-90" />
          <p className="text-slate-500 mb-4">{t('No habits yet. Create your first one.')}</p>
          <Link to="/new" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-400 text-slate-950 font-semibold hover:bg-brand-300 transition">
            {t('New Habit')}
          </Link>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((h) => {
          const c = resolveColor(h.color);
          const future = h.startDate > now;
          const streakMs = future ? 0 : now - h.startDate;
          const d = formatDuration(streakMs);
          const habitEvents = events.filter((e) => e.habitId === h.id);
          const relapses = habitEvents.filter((e) => e.type === 'relapse');
          const bestMs = Math.max(streakMs, ...relapses.map((e) => e.durationMs ?? 0), 0);
          const attempts = relapses.length + 1;
          const streakDays = streakMs / 86400000;
          const g = goalService.goalsFor(streakDays, h.goalDays);
          return (
            <Link key={h.id} to={`/habit/${h.id}`} className="card-hover block rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/60 p-5">
              <div className="flex items-center gap-3 mb-4">
                <HabitGlyph habit={h} className="w-11 h-11 rounded-2xl shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold tracking-tight truncate" style={{ color: c.bg }}>{h.name}</div>
                  <div className="text-xs text-slate-500 truncate">{h.description || '—'}</div>
                </div>
              </div>
              {future ? (
                <div className="text-sm text-amber-600">{t('Has not yet started')}</div>
              ) : (
                <>
                  <div className="mt-1">
                    <HabitTimer years={d.years} days={d.days} hours={d.hours} minutes={d.minutes} seconds={d.seconds} color={c.bg} soft={c.soft} percent={g.percent} />
                  </div>
                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                    <span>{t('Best {value}', { value: formatCompact(bestMs) })}</span>
                    <span>{t('Attempts {value}', { value: attempts })}</span>
                    <span className="ms-auto font-medium text-slate-600 dark:text-slate-300">{Math.round(g.percent)}%</span>
                  </div>
                </>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}