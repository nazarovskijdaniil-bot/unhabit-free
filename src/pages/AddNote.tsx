import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { noteService } from '../services/noteService';
import { useI18n } from '../hooks/useI18n';
import { DateTimePicker } from '../components/DateTimePicker';

export function AddNote() {
  const { t } = useI18n();
  const { id } = useParams();
  const nav = useNavigate();
  const [content, setContent] = useState('');
  const [mood, setMood] = useState(3);
  const [date, setDate] = useState(() => Date.now());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !content.trim()) return;
    await noteService.create({ habitId: id, content: content.trim(), mood, date });
    nav(`/habit/${id}`);
  }

  return (
    <form onSubmit={submit} className="space-y-4 max-w-xl">
      <h1 className="font-brand text-2xl font-semibold tracking-tight">{t('Add Note')}</h1>
      <div>
        <label className="label">{t('Date')}</label>
        <DateTimePicker value={date} onChange={setDate} ariaLabel={t('Date')} />
      </div>
      <div>
        <label className="label">{t('Mood: {mood}/5', { mood })}</label>
        <input type="range" min={1} max={5} value={mood} onChange={(e) => setMood(Number(e.target.value))} className="w-full" />
      </div>
      <div>
        <label className="label">{t('Note')}</label>
        <textarea aria-label={t('Note content')} value={content} onChange={(e) => setContent(e.target.value)} rows={4} required className="field" />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary">{t('Save')}</button>
        <button type="button" onClick={() => nav(-1)} className="btn-secondary">{t('Cancel')}</button>
      </div>
    </form>
  );
}