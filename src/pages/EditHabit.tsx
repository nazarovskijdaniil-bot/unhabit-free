import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { habitService } from '../services/habitService';
import { resolveColor } from '../utils/colors';
import { ICON_EMOJI, normalizeSymbol, symbolTextClass } from '../utils/habitSymbol';
import { DateTimePicker } from '../components/DateTimePicker';
import { HabitColorPicker } from '../components/HabitColorPicker';
import type { HabitColor, HabitIcon } from '../types';

export function EditHabit() {
  const { t } = useI18n();
  const { id } = useParams();
  const nav = useNavigate();
  const habit = useDexieQuery(() => (id ? db.habits.get(id) : undefined), [id]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<HabitIcon>('brand');
  const [symbol, setSymbol] = useState('');
  const [color, setColor] = useState<HabitColor>('indigo');
  const [startDate, setStartDate] = useState(() => Date.now());
  const [goalDays, setGoalDays] = useState('');
  const [loaded, setLoaded] = useState(false);
  const palette = resolveColor(color);
  const brandIcon = `${import.meta.env.BASE_URL}brand-icon.png`;

  useEffect(() => {
    if (habit && !loaded) {
      setName(habit.name);
      setDescription(habit.description || '');
      setIcon(habit.icon);
      setSymbol(habit.symbol || '');
      setColor(habit.color);
      setStartDate(habit.startDate);
      setGoalDays(habit.goalDays ? String(habit.goalDays) : '');
      setLoaded(true);
    }
  }, [habit, loaded]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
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

  return (
    <form onSubmit={submit} className="space-y-5 max-w-xl">
      <h1 className="font-brand text-2xl font-semibold tracking-tight">{t('Edit Habit')}</h1>

      <div className="flex items-start gap-3">
        <div className="shrink-0">
          <label className="label">{t('Icon')}</label>
          <div
            className="group relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl text-2xl"
            style={{ backgroundColor: palette.bg, color: palette.text }}
          >
            {!symbol && icon === 'brand' && (
              <img
                src={brandIcon}
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
            )}
            {!symbol && icon !== 'brand' && (
              <span className={`pointer-events-none absolute inset-0 flex items-center justify-center opacity-60 ${symbolTextClass(ICON_EMOJI[icon], true)}`}>
                {ICON_EMOJI[icon]}
              </span>
            )}
            <input
              aria-label={t('Icon')}
              value={symbol}
              onChange={(event) => setSymbol(normalizeSymbol(event.target.value))}
              onBlur={() => setSymbol(normalizeSymbol(symbol))}
              autoComplete="off"
              spellCheck={false}
              className={`absolute inset-0 z-10 h-full w-full bg-transparent text-center outline-none ${symbol ? symbolTextClass(symbol, true) : 'text-2xl'}`}
              style={{ color: palette.text }}
            />
            <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-inset ring-white/70 opacity-0 transition-opacity group-focus-within:opacity-100" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <label className="label">{t('Name')}</label>
          <input
            aria-label={t('Habit name')}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            className="field min-h-14"
            style={{ color: palette.bg, caretColor: palette.bg }}
          />
        </div>
      </div>

      <div>
        <label className="label">{t('Description')}</label>
        <textarea aria-label={t('Habit description')} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="field" />
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <label className="label mb-0">{t('Color')}</label>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/60 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/40 dark:text-slate-400">
            <span
              className="h-2 w-2 rounded-full ring-1 ring-black/10 dark:ring-white/20"
              style={{ backgroundColor: palette.bg }}
              aria-hidden="true"
            />
            {palette.bg}
          </span>
        </div>
        <div className="mt-2">
          <HabitColorPicker value={color} onChange={setColor} />
        </div>
      </div>

      <div>
        <label className="label">{t('Start date')}</label>
        <DateTimePicker value={startDate} onChange={setStartDate} ariaLabel={t('Start date')} />
      </div>
      <div>
        <label className="label">{t('Custom goal (days, optional)')}</label>
        <input aria-label={t('Custom goal days')} type="number" value={goalDays} onChange={(e) => setGoalDays(e.target.value)} min={1} className="field" />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary">{t('Save')}</button>
        <button type="button" onClick={() => nav(-1)} className="btn-secondary">{t('Cancel')}</button>
      </div>
    </form>
  );
}
