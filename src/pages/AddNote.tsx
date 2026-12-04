import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { noteService } from '../services/noteService';
import { useI18n } from '../hooks/useI18n';
import { toLocalDateTimeInput } from '../utils/format';

export function AddNote() {
  const { t } = useI18n();
  const { id } = useParams();
  const nav = useNavigate();
  const [content, setContent] = useState('');
  const [mood, setMood] = useState(3);
  const [dateStr, setDateStr] = useState(() => toLocalDateTimeInput());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !content.trim()) return;
    const parsed = new Date(dateStr).getTime();
    await noteService.create({ habitId: id, content: content.trim(), mood, date: Number.isNaN(parsed) ? Date.now() : parsed });
    nav(`/habit/${id}`);
  }

  return (
    <form onSubmit={submit} className="space-y-4 max-w-xl">
      <h1 className="text-2xl font-bold">{t('Add Note')}</h1>
      <div>
        <label className="block text-sm mb-1">{t('Date')}</label>
        <input aria-label={t('Date')} type="datetime-local" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
      </div>
      <div>
        <label className="block text-sm mb-1">{t('Mood: {mood}/5', { mood })}</label>
        <input type="range" min={1} max={5} value={mood} onChange={(e) => setMood(Number(e.target.value))} className="w-full" />
      </div>
      <div>
        <label className="block text-sm mb-1">{t('Note')}</label>
        <textarea aria-label={t('Note content')} value={content} onChange={(e) => setContent(e.target.value)} rows={4} required className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-medium">{t('Save')}</button>
        <button type="button" onClick={() => nav(-1)} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">{t('Cancel')}</button>
      </div>
    </form>
  );
}