import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { Link } from 'react-router-dom';
import { HabitGlyph } from '../components/HabitGlyph';
import { resolveColor } from '../utils/colors';
import { habitService } from '../services/habitService';

export function Archive() {
  const { t } = useI18n();
  const all = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const archived = all.filter((h) => h.archived);
  return (
    <div className="space-y-4">
      <h1 className="font-brand text-2xl font-semibold tracking-tight">{t('Archived Habits')}</h1>
      {archived.length === 0 && <div className="text-slate-500">{t('No archived habits.')}</div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {archived.map((h) => {
          const c = resolveColor(h.color);
          return (
            <div key={h.id} className="card p-4">
              <div className="flex items-center gap-3 mb-3">
                <HabitGlyph habit={h} className="w-10 h-10 rounded-xl" />
                <div className="font-semibold" style={{ color: c.bg }}>{h.name}</div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Link to={`/habit/${h.id}`} className="btn-secondary px-3 py-1.5 text-sm">{t('View')}</Link>
                <button onClick={() => habitService.archive(h.id, false)} className="px-3 py-1.5 rounded-xl bg-brand-400 text-slate-950 text-sm">{t('Restore')}</button>
                <button onClick={() => { if (confirm(t('Delete permanently?'))) { habitService.remove(h.id); } }} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-sm">{t('Delete')}</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}