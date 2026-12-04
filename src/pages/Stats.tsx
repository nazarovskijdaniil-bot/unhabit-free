import { useState, useEffect } from 'react';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { statisticsService } from '../services/statisticsService';
import { formatCompact } from '../utils/format';
import { habitSymbol } from '../utils/habitSymbol';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export function Stats() {
  const { t, language } = useI18n();
  const habits = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const [selected, setSelected] = useState<string>('');
  const habit = habits.find((h) => h.id === selected) ?? habits[0];
  const events = useDexieQuery(() => (habit ? db.events.where('habitId').equals(habit.id).toArray() : []), [habit?.id]) ?? [];

  const [stats, setStats] = useState<any>(null);
  const habitId = habit?.id;
  useEffect(() => {
    if (habitId) statisticsService.compute(habitId).then(setStats);
  }, [habitId]);

  const relapseData = events.filter((e) => e.type === 'relapse').map((e) => ({
    date: new Date(e.timestamp).toLocaleDateString(language),
    days: (e.durationMs ?? 0) / 86400000,
  }));

  const attemptsByMonth: Record<string, number> = {};
  events.filter((e) => e.type === 'relapse').forEach((e) => {
    const key = new Date(e.timestamp).toLocaleString(language, { month: 'short', year: '2-digit' });
    attemptsByMonth[key] = (attemptsByMonth[key] || 0) + 1;
  });
  const barData = Object.entries(attemptsByMonth).map(([k, v]) => ({ month: k, relapses: v }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('Statistics')}</h1>
      <select value={habit?.id ?? ''} onChange={(e) => setSelected(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        {habits.map((h) => <option key={h.id} value={h.id}>{habitSymbol(h)} {h.name}</option>)}
      </select>

      {habit && stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card label={t('Current streak')} value={formatCompact(stats.currentStreakMs)} />
          <Card label={t('Best streak')} value={formatCompact(stats.bestStreakMs)} />
          <Card label={t('Attempts')} value={stats.attempts} />
          <Card label={t('Avg streak')} value={formatCompact(stats.avgStreakMs)} />
          <Card label={t('Relapses')} value={stats.relapses} />
          <Card label={t('Total sober days')} value={stats.successfulDays} />
          <Card label={t('Achievements')} value={stats.achievedGoals} />
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <h3 className="font-semibold mb-2">{t('Streak duration per relapse (days)')}</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={relapseData}>
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="days" stroke="#6366f1" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <h3 className="font-semibold mb-2">{t('Relapses per month')}</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={barData}>
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="relapses" fill="#f43f5e" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: any }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}