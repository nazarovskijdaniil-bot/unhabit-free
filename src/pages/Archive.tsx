import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { Link } from 'react-router-dom';
import { COLOR_MAP } from '../utils/colors';
import { habitSymbol, symbolTextClass } from '../utils/habitSymbol';
import { habitService } from '../services/habitService';

export function Archive() {
  const { t } = useI18n();
  const all = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const archived = all.filter((h) => h.archived);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('Archived Habits')}</h1>
      {archived.length === 0 && <div className="text-slate-500">{t('No archived habits.')}</div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {archived.map((h) => {
          const c = COLOR_MAP[h.color];
          return (
            <div key={h.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold ${symbolTextClass(habitSymbol(h))}`} style={{ backgroundColor: c.bg }}>
                  {habitSymbol(h)}
                </div>
                <div className="font-semibold">{h.name}</div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Link to={`/habit/${h.id}`} className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t('View')}</Link>
                <button onClick={() => habitService.archive(h.id, false)} className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-sm">{t('Restore')}</button>
                <button onClick={() => { if (confirm(t('Delete permanently?'))) { habitService.remove(h.id); } }} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-sm">{t('Delete')}</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}