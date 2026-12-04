import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { COLOR_MAP } from '../utils/colors';
import { formatDuration, pad, toLocalDateTimeInput, formatCompact } from '../utils/format';
import { habitSymbol, symbolTextClass } from '../utils/habitSymbol';
import { ProgressRing } from '../components/ProgressRing';
import { goalService } from '../services/goalService';
import { statisticsService } from '../services/statisticsService';
import { Archive, Edit, Plus, AlertTriangle, Trash2, Save, X } from 'lucide-react';
import { noteService } from '../services/noteService';
import { habitService } from '../services/habitService';

export function HabitDetail() {
  const { t, formatDate } = useI18n();
  const { id } = useParams();
  const nav = useNavigate();
  const habit = useDexieQuery(() => (id ? db.habits.get(id) : undefined), [id]);
  const events = useDexieQuery(() => (id ? db.events.where('habitId').equals(id).toArray() : []), [id]) ?? [];
  const notes = useDexieQuery(() => (id ? db.notes.where('habitId').equals(id).toArray() : []), [id]) ?? [];
  const achievements = useDexieQuery(() => (id ? db.achievements.where('habitId').equals(id).toArray() : []), [id]) ?? [];

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [showRelapse, setShowRelapse] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const habitStart = habit?.startDate;
  const minuteBucket = Math.floor(now / 60000);
  const dayBucket = Math.floor(now / 86400000);
  useEffect(() => {
    if (id) statisticsService.compute(id).then(setStats);
  }, [id, events.length, minuteBucket]);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (id && habitStart != null && habitStart <= Date.now()) {
      const ms = Date.now() - habitStart;
      goalService.evaluate(id, ms).then((newly) => {
        if (newly.length > 0) {
          setToast(t('Achievement unlocked: {goals}!', { goals: newly.join(', ') }));
        }
      }).catch(() => {});
    }
  }, [id, habitStart, dayBucket]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (!habit) return <div className="text-center py-16">{t('Loading...')}</div>;

  const c = COLOR_MAP[habit.color];
  const future = habit.startDate > now;
  const streakMs = future ? 0 : now - habit.startDate;
  const d = formatDuration(streakMs);
  const streakDays = streakMs / (1000 * 60 * 60 * 24);
  const { next, percent } = goalService.goalsFor(streakDays, habit.goalDays);
  const goalDays = habit.goalDays ?? next;
  const goalLabel = goalDays === 1 ? t('1 day') : t('{count} days', { count: goalDays });
  const typeLabel = (type: string) =>
    type === 'relapse' ? t('Relapse') : type === 'record' ? t('Record') : type === 'note' ? t('Note') : t('Start');

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-4 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-medium shadow-lg">
          {toast}
        </div>
      )}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold ${symbolTextClass(habitSymbol(habit), true)}`} style={{ backgroundColor: c.bg }}>
            {habitSymbol(habit)}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{habit.name}</h1>
            {habit.description && <p className="text-sm text-slate-500">{habit.description}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          <Link to={`/habit/${id}/edit`} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-sm"><Edit size={14} /> {t('Edit')}</Link>
          <button onClick={() => { if (confirm(t('Archive this habit?'))) { habitService.archive(id!, true); nav('/'); } }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-sm"><Archive size={14} /> {t('Archive')}</button>
        </div>
      </div>

      {/* Timer card */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col items-center">
        {future ? (
          <div className="text-amber-600 font-medium">{t('Has not yet started')}</div>
        ) : (
          <>
            <ProgressRing percent={percent} color={c.bg} size={220}>
              <div className="text-center">
                <div className="text-3xl font-bold tabular-nums" style={{ color: c.bg }}>
                  {d.years > 0 && <span>{d.years}<span className="text-base">y </span></span>}
                  {d.days}<span className="text-base">d</span>
                </div>
                <div className="text-lg tabular-nums text-slate-600 dark:text-slate-300">
                  {pad(d.hours)}:{pad(d.minutes)}:{pad(d.seconds)}
                </div>
              </div>
            </ProgressRing>
            <div className="mt-4 text-sm text-slate-500 text-center">
              <div>{t('Next goal: {goal} · {percent}%', { goal: goalLabel, percent: Math.round(percent) })}</div>
              {streakDays >= 1 && <div>{t('Reached: {count} days', { count: Math.floor(streakDays) })}</div>}
            </div>
          </>
        )}
      </div>

      {/* Stats grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label={t('Current')} value={formatCompact(stats.currentStreakMs)} />
          <StatCard label={t('Best')} value={formatCompact(stats.bestStreakMs)} />
          <StatCard label={t('Attempts')} value={stats.attempts} />
          <StatCard label={t('Relapses')} value={stats.relapses} />
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setShowRelapse(true)} className="px-4 py-2.5 rounded-xl bg-rose-600 text-white font-medium flex items-center gap-1"><AlertTriangle size={16} /> {t('Relapse')}</button>
        <Link to={`/habit/${id}/note`} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-medium flex items-center gap-1"><Plus size={16} /> {t('Add Note')}</Link>
      </div>

      {/* History */}
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">{t('History')}</h2>
        {[...events].sort((a, b) => b.timestamp - a.timestamp).map((e) => (
          <div key={e.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-sm">
            <div className="flex justify-between">
              <span className="font-medium">{typeLabel(e.type)}</span>
              <span className="text-slate-500">{formatDate(e.timestamp)}</span>
            </div>
            {e.durationMs != null && <div className="text-slate-500">{t('Duration: {value}', { value: `${formatDuration(e.durationMs).days}d ${pad(formatDuration(e.durationMs).hours)}h` })}</div>}
            {e.reason && <div>{t('Reason')}: {e.reason}</div>}
            {e.mood && <div>{t('Mood: {mood}/5', { mood: e.mood })}</div>}
            {e.comment && <div className="text-slate-600 dark:text-slate-300">{e.comment}</div>}
          </div>
        ))}
        {events.length === 0 && <div className="text-slate-500 text-sm">{t('No events yet.')}</div>}
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('Notes')}</h2>
          <Link to={`/habit/${id}/note`} className="text-sm text-indigo-600">{t('+ Add')}</Link>
        </div>
        {[...notes].sort((a, b) => b.date - a.date).map((n) => (
          <NoteRow key={n.id} note={n} />
        ))}
        {notes.length === 0 && <div className="text-slate-500 text-sm">{t('No notes yet.')}</div>}
      </div>

      {/* Achievements */}
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">{t('Achievements')}</h2>
        <div className="flex flex-wrap gap-2">
          {achievements.map((a) => (
            <span key={a.id} className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-xs font-medium">{a.goalDays === 1 ? t('1 day') : t('{count} days', { count: a.goalDays })}</span>
          ))}
          {achievements.length === 0 && <span className="text-slate-500 text-sm">{t('None yet.')}</span>}
        </div>
      </div>

      {showRelapse && <RelapseModal habitId={habit.id} onClose={() => setShowRelapse(false)} />}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: any }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}

function RelapseModal({ habitId, onClose }: { habitId: string; onClose: () => void }) {
  const { t } = useI18n();
  const [dateStr, setDateStr] = useState(() => toLocalDateTimeInput());
  const [reason, setReason] = useState('');
  const [mood, setMood] = useState(3);
  const [comment, setComment] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = new Date(dateStr).getTime();
    const { relapseService } = await import('../services/relapseService');
    await relapseService.relapse({ habitId, timestamp: Number.isNaN(parsed) ? Date.now() : parsed, reason, mood, comment });
    onClose();
  }
  return (
    <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 w-full max-w-md space-y-3" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold">{t('Register Relapse')}</h3>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">{t('Date & time')}</label>
            <input aria-label={t('Relapse date')} type="datetime-local" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </div>
          <div>
            <label className="block text-sm mb-1">{t('Reason')}</label>
            <input aria-label={t('Relapse reason')} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </div>
          <div>
            <label className="block text-sm mb-1">{t('Mood: {mood}/5', { mood })}</label>
            <input type="range" min={1} max={5} value={mood} onChange={(e) => setMood(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label className="block text-sm mb-1">{t('Comment')}</label>
            <textarea aria-label={t('Relapse comment')} value={comment} onChange={(e) => setComment(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white font-medium">{t('Confirm')}</button>
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">{t('Cancel')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NoteRow({ note }: { note: any }) {
  const { t, formatDate } = useI18n();
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(note.content);
  const [mood, setMood] = useState(note.mood ?? 3);

  async function save() {
    await noteService.update(note.id, { content, mood });
    setEditing(false);
  }
  async function remove() {
    if (confirm(t('Delete this note?'))) await noteService.remove(note.id);
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-sm">
      <div className="flex justify-between items-start gap-2">
        <div className="text-slate-500 text-xs mb-1">{formatDate(note.date)} {note.mood ? `· ${t('Mood: {mood}/5', { mood: note.mood })}` : ''}</div>
        <div className="flex gap-1">
          {!editing && <button aria-label={t('Edit note')} onClick={() => setEditing(true)} className="p-1 text-slate-400 hover:text-indigo-600"><Edit size={14} /></button>}
          <button aria-label={t('Delete note')} onClick={remove} className="p-1 text-slate-400 hover:text-rose-600"><Trash2 size={14} /></button>
        </div>
      </div>
      {editing ? (
        <div className="space-y-2 mt-1">
          <textarea aria-label={t('Note content')} value={content} onChange={(e) => setContent(e.target.value)} rows={3} className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
          <div className="flex items-center gap-2">
            <span className="text-xs">{t('Mood: {mood}/5', { mood })}</span>
            <input type="range" min={1} max={5} value={mood} onChange={(e) => setMood(Number(e.target.value))} />
          </div>
          <div className="flex gap-2">
            <button onClick={save} className="px-2 py-1 rounded-lg bg-indigo-600 text-white flex items-center gap-1"><Save size={13} /> {t('Save')}</button>
            <button onClick={() => setEditing(false)} className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1"><X size={13} /> {t('Cancel')}</button>
          </div>
        </div>
      ) : (
        <div>{note.content}</div>
      )}
    </div>
  );
}