import { useMemo, useState } from 'react';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { formatCompact } from '../utils/format';
import { COLOR_MAP } from '../utils/colors';
import { habitSymbol } from '../utils/habitSymbol';
import { Link } from 'react-router-dom';

type Filter = 'all' | 'relapse' | 'note' | 'record' | 'start';

export function History() {
  const { t, formatDate } = useI18n();
  const habits = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const events = useDexieQuery(() => db.events.toArray(), []) ?? [];
  const [filter, setFilter] = useState<Filter>('all');
  const [habitId, setHabitId] = useState('all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

  const habitMap = useMemo(() => Object.fromEntries(habits.map((h) => [h.id, h])), [habits]);

  const filtered = useMemo(() => {
    let list = events.filter((e) => filter === 'all' || e.type === filter);
    if (habitId !== 'all') list = list.filter((e) => e.habitId === habitId);
    list.sort((a, b) => (sort === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp));
    return list;
  }, [events, filter, habitId, sort]);

  const typeLabel = (type: string) =>
    type === 'relapse' ? t('Relapse') : type === 'record' ? t('Record') : type === 'note' ? t('Note') : t('Start');

  return (
    <div className="space-y-4">
      <h1 className="font-brand text-2xl font-semibold tracking-tight">{t('History')}</h1>
      <div className="flex flex-wrap gap-2">
        <select value={habitId} onChange={(e) => setHabitId(e.target.value)} className="px-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 text-sm outline-none focus:border-brand-400">
          <option value="all">{t('All habits')}</option>
          {habits.map((h) => <option key={h.id} value={h.id}>{habitSymbol(h)} {h.name}</option>)}
        </select>
        <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="px-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 text-sm outline-none focus:border-brand-400">
          <option value="all">{t('All events')}</option>
          <option value="relapse">{t('Relapses')}</option>
          <option value="note">{t('Notes')}</option>
          <option value="record">{t('Records')}</option>
          <option value="start">{t('Starts')}</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as any)} className="px-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 text-sm outline-none focus:border-brand-400">
          <option value="newest">{t('Newest first')}</option>
          <option value="oldest">{t('Oldest first')}</option>
        </select>
      </div>

      {filtered.length === 0 && <div className="text-slate-500">{t('No events found.')}</div>}

      <div className="space-y-2">
        {filtered.map((e) => {
          const h = habitMap[e.habitId];
          return (
            <Link key={e.id} to={`/habit/${e.habitId}`} className="block card p-3 text-sm hover:shadow-sm">
              <div className="flex justify-between items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: h ? COLOR_MAP[h.color].bg : '#94a3b8' }} />
                  <span className="font-medium">{typeLabel(e.type)}</span>
                  <span className="text-slate-500">· {h ? `${habitSymbol(h)} ${h.name}` : t('Unknown')}</span>
                </div>
                <span className="text-slate-500 text-xs">{formatDate(e.timestamp)}</span>
              </div>
              {e.durationMs != null && e.durationMs > 0 && (
                <div className="text-slate-500 mt-1">
                  {t('Duration: {value}', { value: formatCompact(e.durationMs) })}
                </div>
              )}
              {e.reason && <div className="mt-1">{t('Reason')}: {e.reason}</div>}
              {e.comment && <div className="mt-1 text-slate-600 dark:text-slate-300">{e.comment}</div>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}