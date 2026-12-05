import { useState, useMemo, useEffect } from 'react';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { COLOR_MAP } from '../utils/colors';
import { formatDuration, pad, formatCompact } from '../utils/format';
import { habitSymbol, symbolTextClass } from '../utils/habitSymbol';
import { goalService } from '../services/goalService';

export function Home() {
  const { t } = useI18n();
  const habits = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const events = useDexieQuery(() => db.events.toArray(), []) ?? [];
  const sortedHabits = useMemo(() => [...habits].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [habits]);

  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'order' | 'name' | 'streak'>('order');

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
      </div>
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input aria-label={t('Search habits')} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search habits...')} className="w-full ps-9 pe-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-400/20" />
        </div>
        <select aria-label={t('Sort habits')} value={sort} onChange={(e) => setSort(e.target.value as any)} className="px-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 text-sm outline-none focus:border-brand-400">
          <option value="order">{t('Custom order')}</option>
          <option value="name">{t('Name')}</option>
          <option value="streak">{t('Streak')}</option>
        </select>
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <img src="/brand-icon.png" alt="" className="w-20 h-20 mx-auto mb-4 rounded-2xl object-cover ring-1 ring-brand-400/25 opacity-90" />
          <p className="text-slate-500 mb-4">{t('No habits yet. Create your first one.')}</p>
          <Link to="/new" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-400 text-slate-950 font-semibold hover:bg-brand-300 transition">
            {t('New Habit')}
          </Link>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((h) => {
          const c = COLOR_MAP[h.color];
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
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 ring-1 ring-black/5 dark:ring-white/10 ${symbolTextClass(habitSymbol(h))}`} style={{ backgroundColor: c.bg }}>
                  {habitSymbol(h)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold tracking-tight truncate">{h.name}</div>
                  <div className="text-xs text-slate-500 truncate">{h.description || '—'}</div>
                </div>
                <div className="relative w-9 h-9 shrink-0">
                  <svg viewBox="0 0 36 36" className="w-9 h-9 -rotate-90">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-200 dark:text-slate-800" />
                    <circle cx="18" cy="18" r="15" fill="none" stroke={c.bg} strokeWidth="3" strokeLinecap="round" strokeDasharray={2 * Math.PI * 15} strokeDashoffset={2 * Math.PI * 15 * (1 - g.percent / 100)} />
                  </svg>
                </div>
              </div>
              {future ? (
                <div className="text-sm text-amber-600">{t('Has not yet started')}</div>
              ) : (
                <>
                  <div className="text-2xl font-semibold tracking-tight tabular-nums" style={{ color: c.bg }}>
                    {d.years > 0 && `${d.years}y `}{d.days}d {pad(d.hours)}:{pad(d.minutes)}:{pad(d.seconds)}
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