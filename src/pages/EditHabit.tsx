import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { habitService } from '../services/habitService';
import { COLOR_LIST, COLOR_MAP } from '../utils/colors';
import { toLocalDateTimeInput } from '../utils/format';
import { ICON_EMOJI, normalizeSymbol } from '../utils/habitSymbol';
import type { HabitColor, HabitIcon } from '../types';

const QUICK_SYMBOLS = ['🚬','🍷','☕','🎮','📱','🍬','🎲','📺','💊','🛍️','💬','❤️','🧠','⚡','🚭','🥗','💪','🏃','🎯','🌙','⭐','🔥','💧','🍎'];

export function EditHabit() {
  const { t } = useI18n();
  const { id } = useParams();
  const nav = useNavigate();
  const habit = useDexieQuery(() => (id ? db.habits.get(id) : undefined), [id]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<HabitIcon>('heart');
  const [symbol, setSymbol] = useState('');
  const [color, setColor] = useState<HabitColor>('indigo');
  const [startStr, setStartStr] = useState('');
  const [goalDays, setGoalDays] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (habit && !loaded) {
      setName(habit.name);
      setDescription(habit.description || '');
      setIcon(habit.icon);
      setSymbol(habit.symbol || ICON_EMOJI[habit.icon] || '');
      setColor(habit.color);
      setStartStr(toLocalDateTimeInput(habit.startDate));
      setGoalDays(habit.goalDays ? String(habit.goalDays) : '');
      setLoaded(true);
    }
  }, [habit, loaded]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    const parsed = new Date(startStr).getTime();
    const startDate = Number.isNaN(parsed) ? Date.now() : parsed;
    await habitService.update(id, {
      name: name.trim(),
      description: description.trim() || undefined,
      icon,
      symbol: normalizeSymbol(symbol) || undefined,
      color,
      startDate,
      goalDays: goalDays ? Number(goalDays) : undefined,
    });
    nav(`/habit/${id}`);
  }

  if (!habit) return <div>{t('Loading...')}</div>;

  const preview = symbol.trim() || ICON_EMOJI[icon];

  return (
    <form onSubmit={submit} className="space-y-5 max-w-xl">
      <h1 className="text-2xl font-bold">{t('Edit Habit')}</h1>
      <div>
        <label className="block text-sm font-medium mb-1">{t('Name')}</label>
        <input aria-label={t('Habit name')} value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">{t('Description')}</label>
        <textarea aria-label={t('Habit description')} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">{t('Icon')}</label>
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center text-2xl text-white" style={{ backgroundColor: COLOR_MAP[color].bg }}>
            <span aria-hidden="true">{preview}</span>
          </div>
          <div className="relative flex-1">
            <input
              aria-label={t('Icon')}
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              onBlur={() => setSymbol(normalizeSymbol(symbol))}
              maxLength={16}
              className="w-full px-3 py-2 pe-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-lg"
              placeholder="🙂 🚬 ☕ 🎯"
            />
            {symbol && (
              <button type="button" aria-label={t('Delete')} onClick={() => setSymbol('')} className="absolute end-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">×</button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {QUICK_SYMBOLS.map((s) => (
            <button type="button" key={s} onClick={() => { setSymbol(s); setIcon('heart'); }} className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-lg leading-none">
              {s}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">{t('Color')}</label>
        <div className="flex flex-wrap gap-2">
          {COLOR_LIST.map((c) => (
            <button type="button" key={c} onClick={() => setColor(c)} className={`w-8 h-8 rounded-full border-2 ${color === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'}`} style={{ backgroundColor: COLOR_MAP[c].bg }} />
          ))}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">{t('Start date')}</label>
        <input aria-label={t('Start date')} type="datetime-local" value={startStr} onChange={(e) => setStartStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">{t('Custom goal (days, optional)')}</label>
        <input aria-label={t('Custom goal days')} type="number" value={goalDays} onChange={(e) => setGoalDays(e.target.value)} min={1} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700">{t('Save')}</button>
        <button type="button" onClick={() => nav(-1)} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">{t('Cancel')}</button>
      </div>
    </form>
  );
}