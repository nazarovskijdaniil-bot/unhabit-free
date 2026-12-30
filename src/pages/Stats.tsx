import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck, Medal, Repeat2, ShieldCheck, Sparkles, TrendingUp, Trophy,
} from 'lucide-react';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { AUTO_GOALS_DAYS } from '../types';
import { resolveColor } from '../utils/colors';
import { HabitGlyph } from '../components/HabitGlyph';
import { goalService } from '../services/goalService';
import {
  DAY_MS,
  buildAttempts,
  buildCalendarGrid,
  buildMonthlyBuckets,
  buildSoberDayKeys,
  buildSoberIntervals,
  type CalendarDay,
  type MonthBucket,
} from '../utils/habitStats';

type Translate = (phrase: string, params?: Record<string, string | number>) => string;

function formatLongDate(timestamp: number, language: string): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(timestamp));
}

function formatShortDate(timestamp: number, language: string): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' }).format(new Date(timestamp));
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function localDayNumber(timestamp: number): number {
  const date = new Date(timestamp);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

function unitLabel(language: string, unit: 'day' | 'hour' | 'minute', count: number): string {
  try {
    const parts = new Intl.NumberFormat(language, {
      style: 'unit',
      unit,
      unitDisplay: 'short',
    }).formatToParts(count);
    const label = parts.filter((part) => part.type === 'unit').map((part) => part.value).join('');
    if (label) return label;
  } catch {
    // Fall back to a short Latin unit on runtimes without unit formatting.
  }
  return unit === 'day' ? 'd' : unit === 'hour' ? 'h' : 'm';
}

function formatStatDuration(ms: number, language: string): string {
  if (ms <= 0) return `0 ${unitLabel(language, 'minute', 0)}`;
  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor((ms % DAY_MS) / 3_600_000);
  if (days >= 1) {
    const dayText = `${new Intl.NumberFormat(language).format(days)} ${unitLabel(language, 'day', days)}`;
    return hours > 0 ? `${dayText} ${hours} ${unitLabel(language, 'hour', hours)}` : dayText;
  }
  if (hours >= 1) {
    const minutes = Math.floor((ms % 3_600_000) / 60_000);
    const hourText = `${hours} ${unitLabel(language, 'hour', hours)}`;
    return minutes > 0 ? `${hourText} ${minutes} ${unitLabel(language, 'minute', minutes)}` : hourText;
  }
  const minutes = Math.floor(ms / 60_000);
  return `${minutes} ${unitLabel(language, 'minute', minutes)}`;
}

export function Stats() {
  const { t, language } = useI18n();
  const habitsQuery = useDexieQuery(() => db.habits.toArray(), []);
  const eventsQuery = useDexieQuery(() => db.events.toArray(), []);
  const achievementsQuery = useDexieQuery(() => db.achievements.toArray(), []);

  const [selected, setSelected] = useState('');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const habits = useMemo(() => habitsQuery ?? [], [habitsQuery]);
  const sortedHabits = useMemo(
    () => [...habits].sort(
      (a, b) => Number(a.archived) - Number(b.archived) || (a.order ?? 0) - (b.order ?? 0),
    ),
    [habits],
  );
  const habit = sortedHabits.find((h) => h.id === selected) ?? sortedHabits[0];
  const habitId = habit?.id;

  const events = useMemo(() => eventsQuery ?? [], [eventsQuery]);
  const habitEvents = useMemo(
    () => (habitId ? events.filter((event) => event.habitId === habitId) : []),
    [events, habitId],
  );
  const relapses = useMemo(
    () => habitEvents.filter((event) => event.type === 'relapse').sort((a, b) => a.timestamp - b.timestamp),
    [habitEvents],
  );
  const habitAchievements = useMemo(
    () => (habitId ? (achievementsQuery ?? []).filter((item) => item.habitId === habitId) : []),
    [achievementsQuery, habitId],
  );

  const model = useMemo(() => {
    if (!habit) return null;
    const attempts = buildAttempts(habit.startDate, relapses, now);
    const intervals = buildSoberIntervals(attempts);
    const soberDayKeys = buildSoberDayKeys(intervals, relapses);
    const calendar = buildCalendarGrid(20, now, intervals, relapses);

    const earliestStart = Math.min(
      habit.startDate,
      ...attempts.map((attempt) => attempt.start).filter((value) => Number.isFinite(value)),
    );
    const startDate = new Date(earliestStart);
    const nowDate = new Date(now);
    const monthsSinceStart = (nowDate.getFullYear() - startDate.getFullYear()) * 12 + (nowDate.getMonth() - startDate.getMonth());
    const monthCount = Math.min(6, Math.max(3, monthsSinceStart + 1));
    const months = buildMonthlyBuckets(monthCount, now, intervals, relapses);

    const currentMs = attempts[attempts.length - 1]?.durationMs ?? 0;
    const pastAttempts = attempts.slice(0, -1);
    const pastBestMs = pastAttempts.reduce((max, attempt) => Math.max(max, attempt.durationMs), 0);
    const bestMs = Math.max(currentMs, pastBestMs);
    const totalMs = attempts.reduce((sum, attempt) => sum + attempt.durationMs, 0);
    const avgMs = attempts.length ? totalMs / attempts.length : 0;
    const trackedDays = Math.max(0, Math.round(localDayNumber(now) - localDayNumber(earliestStart)) + 1);
    const streakDays = currentMs / DAY_MS;
    const goals = goalService.goalsFor(streakDays, habit.goalDays);
    const allGoalsReached = streakDays > 0 && goals.current === goals.next && streakDays >= goals.next;
    const totalGoals = AUTO_GOALS_DAYS.length
      + (habit.goalDays && !(AUTO_GOALS_DAYS as readonly number[]).includes(habit.goalDays) ? 1 : 0);
    const bestIndex = attempts.reduce(
      (best, attempt, index) => (attempt.durationMs > attempts[best].durationMs ? index : best),
      0,
    );
    const reasonCounts = new Map<string, number>();
    for (const event of relapses) {
      const reason = event.reason?.trim();
      if (!reason) continue;
      reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
    }
    const reasons = [...reasonCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

    return {
      attempts,
      calendar,
      months,
      currentMs,
      pastBestMs,
      bestMs,
      totalMs,
      avgMs,
      trackedDays,
      streakDays,
      goals,
      allGoalsReached,
      totalGoals,
      bestIndex,
      reasons,
      soberDays: soberDayKeys.size,
      future: habit.startDate > now,
    };
  }, [habit, relapses, now]);

  if (habitsQuery === undefined || eventsQuery === undefined || achievementsQuery === undefined) {
    return <div className="py-10 text-sm text-slate-500">{t('Loading...')}</div>;
  }

  const header = (
    <div>
      <h1 className="font-brand text-2xl font-semibold tracking-tight">{t('Statistics')}</h1>
      <p className="mt-1 text-sm text-slate-500">{t('Your progress at a glance')}</p>
    </div>
  );

  if (!habit || !model) {
    return (
      <div className="space-y-5">
        {header}
        <div className="card px-6 py-12 text-center">
          <img
            src={`${import.meta.env.BASE_URL}brand-icon.png`}
            alt=""
            className="mx-auto mb-4 h-16 w-16 rounded-2xl object-cover opacity-90 ring-1 ring-brand-400/25"
          />
          <p className="mb-4 text-slate-500">{t('No habits yet. Create your first one.')}</p>
          <Link to="/new" className="btn-primary">{t('New Habit')}</Link>
        </div>
      </div>
    );
  }

  const c = resolveColor(habit.color);
  const achievedCount = Math.min(habitAchievements.length, model.totalGoals);
  const totalDays = Math.floor(model.currentMs / DAY_MS);
  const streakValue = totalDays >= 1
    ? new Intl.NumberFormat(language).format(totalDays)
    : formatStatDuration(model.currentMs, language);
  const dayUnit = unitLabel(language, 'day', Math.max(1, totalDays));
  const goalLabel = model.goals.next === 1 ? t('1 day') : t('{count} days', { count: model.goals.next });
  const daysToGoal = Math.max(0, Math.ceil(model.goals.next - model.streakDays));
  const isNewRecord = !model.future && relapses.length > 0 && model.currentMs > 0 && model.currentMs > model.pastBestMs;

  return (
    <div className="space-y-5">
      {header}

      {sortedHabits.length > 1 && (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={t('My Habits')}>
          {sortedHabits.map((item) => {
            const itemColor = resolveColor(item.color);
            const active = item.id === habit.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(item.id)}
                className={`flex shrink-0 items-center gap-2 rounded-2xl border py-1.5 pe-3.5 ps-1.5 text-sm font-medium transition ${
                  active
                    ? 'font-semibold text-slate-900 dark:text-white shadow-sm'
                    : 'border-slate-200/70 bg-white/50 text-slate-600 hover:bg-white/80 dark:border-slate-800/70 dark:bg-slate-900/40 dark:text-slate-400 dark:hover:bg-slate-900/60'
                }`}
                style={active ? { borderColor: itemColor.bg, backgroundColor: itemColor.soft } : undefined}
              >
                <HabitGlyph habit={item} className="h-8 w-8 rounded-xl" />
                <span className="max-w-[10rem] truncate">{item.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Hero */}
      <section
        className="relative overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/80 p-5 dark:border-slate-800/80 dark:bg-slate-900/55 sm:p-7"
        style={{ backgroundImage: `linear-gradient(135deg, ${c.soft} 0%, transparent 52%)` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-16 -top-24 h-56 w-56 rounded-full opacity-60 blur-3xl"
          style={{ backgroundColor: `${c.bg}2e` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -start-10 h-48 w-48 rounded-full opacity-40 blur-3xl"
          style={{ backgroundColor: `${c.soft}` }}
        />

        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <HabitGlyph habit={habit} large className="h-12 w-12 shrink-0 rounded-2xl sm:h-14 sm:w-14" />
              <div className="min-w-0">
                <div className="truncate text-lg font-semibold tracking-tight sm:text-xl">{habit.name}</div>
                <div className="mt-0.5 truncate text-xs text-slate-500">
                  {t('Since {date}', { date: formatLongDate(habit.startDate, language) })}
                </div>
              </div>
            </div>
            {!model.future && relapses.length === 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Sparkles size={12} /> {t('No relapses')}
              </span>
            )}
            {isNewRecord && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                <Trophy size={12} /> {t('Record')}
              </span>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c.bg }} />
                {t('Current streak')}
              </div>
              {model.future ? (
                <div className="mt-2 text-2xl font-semibold tracking-tight text-amber-600 dark:text-amber-400">
                  {t('Has not yet started')}
                </div>
              ) : (
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="font-brand text-4xl font-semibold leading-none tracking-tight tabular-nums sm:text-5xl">
                    {streakValue}
                  </span>
                  {totalDays >= 1 && (
                    <span className="text-sm font-semibold text-slate-500 sm:text-base">{dayUnit}</span>
                  )}
                </div>
              )}
            </div>

            {!model.future && (
              <div className="w-full rounded-2xl border border-slate-200/70 bg-white/65 px-4 py-3.5 dark:border-slate-800/70 dark:bg-slate-950/30 sm:w-72">
                {model.allGoalsReached ? (
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
                    <Trophy size={16} /> {t('All goals reached')}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-slate-500">{t('Next goal')}</span>
                      <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {goalLabel} · {Math.round(model.goals.percent)}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-[width] duration-700"
                        style={{
                          width: `${model.goals.percent > 0 ? Math.max(3, Math.min(100, model.goals.percent)) : 0}%`,
                          backgroundColor: c.bg,
                        }}
                      />
                    </div>
                    <div className="mt-2 text-[11px] text-slate-500">
                      {t('{count} days to go', { count: daysToGoal })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Key numbers */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard
          icon={<Trophy size={17} />}
          label={t('Best streak')}
          value={formatStatDuration(model.bestMs, language)}
          soft={c.soft}
        />
        <StatCard
          icon={<TrendingUp size={17} />}
          label={t('Avg streak')}
          value={formatStatDuration(model.avgMs, language)}
          hint={`${t('Attempts')}: ${model.attempts.length}`}
          soft={c.soft}
        />
        <StatCard
          icon={<Repeat2 size={17} />}
          label={t('Attempts')}
          value={model.attempts.length}
          hint={model.future ? undefined : relapses.length === 0 ? t('No relapses') : `${t('Relapses')}: ${relapses.length}`}
          soft={c.soft}
        />
        <StatCard
          icon={<ShieldCheck size={17} />}
          label={t('Relapses')}
          value={relapses.length}
          hint={relapses.length === 0 ? t('None yet.') : `${t('Attempts')}: ${model.attempts.length}`}
          tone={relapses.length === 0 ? 'good' : 'danger'}
        />
        <StatCard
          icon={<CalendarCheck size={17} />}
          label={t('Sober days')}
          value={model.soberDays}
          hint={model.future ? undefined : t('of {count} days', { count: model.trackedDays })}
          soft={c.soft}
        />
        <StatCard
          icon={<Medal size={17} />}
          label={t('Achievements')}
          value={achievedCount}
          hint={t('of {count} goals', { count: model.totalGoals })}
          tone="amber"
        />
      </div>

      {/* Calendar + monthly activity */}
      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-4 sm:p-5 lg:col-span-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-semibold tracking-tight">{t('Calendar')}</h2>
            <span className="text-[11px] text-slate-500">{t('Last 20 weeks')}</span>
          </div>
          <ActivityCalendar days={model.calendar} weeks={20} color={c.bg} language={language} t={t} />
        </section>

        <section className="card p-4 sm:p-5 lg:col-span-2">
          <h2 className="font-semibold tracking-tight">{t('Activity by month')}</h2>
          <p className="mt-0.5 text-[11px] text-slate-500">{t('Sober days per month')}</p>
          <MonthlyActivity months={model.months} color={c.bg} language={language} t={t} />
        </section>
      </div>

      {/* Streak history */}
      <section className="card p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="font-semibold tracking-tight">{t('Streak history')}</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">{t('Each attempt is a step forward')}</p>
          </div>
          {model.attempts.length > 1 && (
            <span className="shrink-0 text-[11px] tabular-nums text-slate-500">
              {t('Attempts')}: {model.attempts.length}
            </span>
          )}
        </div>

        {model.future ? (
          <p className="mt-4 text-sm text-slate-500">{t('Has not yet started')}</p>
        ) : (
          <>
            <AttemptHistory
              color={c.bg}
              attempts={model.attempts}
              bestMs={model.bestMs}
              bestIndex={model.bestIndex}
              language={language}
              t={t}
            />
            {model.reasons.length > 0 && <ReasonChips reasons={model.reasons} t={t} />}
          </>
        )}

        {relapses.length === 0 && !model.future && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
            <Sparkles size={14} className="mt-0.5 shrink-0" />
            {t('No relapses yet. Every day continues your first streak.')}
          </p>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  soft,
  tone = 'habit',
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  hint?: string;
  soft?: string;
  tone?: 'habit' | 'good' | 'danger' | 'amber';
}) {
  const toneClass =
    tone === 'good'
      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
      : tone === 'danger'
        ? 'bg-rose-500/10 text-rose-500 dark:text-rose-400'
        : tone === 'amber'
          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
          : 'text-slate-700 dark:text-slate-200';
  return (
    <div className="card flex flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase leading-tight tracking-[0.12em] text-slate-500">
          {label}
        </span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${toneClass}`}
          style={tone === 'habit' ? { backgroundColor: soft } : undefined}
        >
          {icon}
        </span>
      </div>
      <div>
        <div className="text-xl font-semibold leading-none tracking-tight tabular-nums sm:text-2xl">{value}</div>
        {hint && <div className="mt-1.5 truncate text-[11px] text-slate-500">{hint}</div>}
      </div>
    </div>
  );
}

function ActivityCalendar({
  days,
  weeks,
  color,
  language,
  t,
}: {
  days: CalendarDay[];
  weeks: number;
  color: string;
  language: string;
  t: Translate;
}) {
  const columns = useMemo(
    () => Array.from({ length: weeks }, (_, week) => days.slice(week * 7, week * 7 + 7)),
    [days, weeks],
  );
  const monthLabels = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(language, { month: 'short' });
    return columns.map((column, index) => {
      const first = column[0];
      if (!first) return '';
      const date = new Date(first.timestamp);
      if (index === 0) return capitalize(formatter.format(date).replace(/\.$/, ''));
      const previous = columns[index - 1]?.[0];
      if (!previous) return '';
      const previousDate = new Date(previous.timestamp);
      return date.getMonth() !== previousDate.getMonth()
        ? capitalize(formatter.format(date).replace(/\.$/, ''))
        : '';
    });
  }, [columns, language]);
  const weekdayLabels = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(language, { weekday: 'short' });
    // 2024-01-01 is a Monday.
    return Array.from({ length: 7 }, (_, index) => formatter.format(new Date(2024, 0, 1 + index)));
  }, [language]);

  const statusLabel = (day: CalendarDay) =>
    day.status === 'sober' ? t('Sober day') : day.status === 'relapse' ? t('Relapse') : t('No data');

  return (
    <div className="mt-4">
      <div dir="ltr" className="no-scrollbar overflow-x-auto pb-1">
        <div className="min-w-[270px]">
          <div className="flex gap-1">
            <div className="w-6 shrink-0" />
            <div
              className="grid flex-1 gap-1"
              style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
            >
              {monthLabels.map((label, index) => (
                <div
                  key={index}
                  className="overflow-visible whitespace-nowrap text-[9px] font-medium leading-none text-slate-400"
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1.5 flex gap-1">
            <div
              className="grid w-6 shrink-0 gap-1"
              style={{ gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}
            >
              {weekdayLabels.map((label, index) => (
                <div
                  key={index}
                  className="flex items-center text-[9px] font-medium leading-none text-slate-400"
                >
                  {index === 0 || index === 2 || index === 4 ? label : ''}
                </div>
              ))}
            </div>
            <div
              className="grid flex-1 gap-1"
              style={{
                gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
                gridAutoFlow: 'column',
                gridAutoColumns: 'minmax(0, 1fr)',
              }}
            >
              {days.map((day) => {
                const isSober = day.status === 'sober';
                const isRelapse = day.status === 'relapse';
                const background = isSober
                  ? color
                  : isRelapse
                    ? '#f43f5e'
                    : undefined;
                const neutral = isSober || isRelapse
                  ? ''
                  : day.status === 'before'
                    ? 'bg-slate-200/60 dark:bg-slate-800/60'
                    : 'bg-slate-100/80 dark:bg-slate-800/25';
                return (
                  <div
                    key={day.key}
                    title={`${formatLongDate(day.timestamp, language)} · ${statusLabel(day)}`}
                    className={`aspect-square w-full rounded-[4px] transition-transform duration-150 hover:scale-110 sm:rounded-[5px] ${neutral} ${
                      day.isToday ? 'ring-2 ring-slate-900/70 ring-offset-1 ring-offset-white dark:ring-white/80 dark:ring-offset-slate-900' : ''
                    }`}
                    style={background ? { backgroundColor: background } : undefined}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
          {t('Sober day')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-rose-500" />
          {t('Relapse')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-slate-200/80 dark:bg-slate-800" />
          {t('No data')}
        </span>
      </div>
    </div>
  );
}

function MonthlyActivity({
  months,
  color,
  language,
  t,
}: {
  months: MonthBucket[];
  color: string;
  language: string;
  t: Translate;
}) {
  const monthShort = useMemo(
    () => new Intl.DateTimeFormat(language, { month: 'short' }),
    [language],
  );
  const monthLong = useMemo(
    () => new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }),
    [language],
  );
  const totalRelapses = months.reduce((sum, bucket) => sum + bucket.relapses, 0);

  return (
    <div className="mt-4">
      <div className="flex h-40 items-end justify-between gap-2 sm:h-48 sm:gap-3">
        {months.map((bucket) => {
          const soberPct = (bucket.soberDays / bucket.daysInMonth) * 100;
          const relapseUnits = Math.min(Math.max(0, bucket.daysInMonth - bucket.soberDays), bucket.relapses);
          const relapsePct = (relapseUnits / bucket.daysInMonth) * 100;
          const label = capitalize(monthShort.format(new Date(bucket.year, bucket.month, 1)).replace(/\.$/, ''));
          const title = `${monthLong.format(new Date(bucket.year, bucket.month, 1))}: ${t('Sober days')} — ${bucket.soberDays}, ${t('Relapses')} — ${bucket.relapses}`;
          return (
            <div key={`${bucket.year}-${bucket.month}`} className="flex h-full flex-1 flex-col items-center gap-2" title={title}>
              <div className="flex w-full flex-1 items-end justify-center">
                <div className="flex h-full w-full max-w-[34px] flex-col justify-end overflow-hidden rounded-xl bg-slate-100/80 dark:bg-slate-800/40">
                  {relapseUnits > 0 && (
                    <div
                      className="w-full bg-rose-500 transition-[height] duration-500"
                      style={{
                        height: `${relapsePct}%`,
                        minHeight: 3,
                        borderTopLeftRadius: 5,
                        borderTopRightRadius: 5,
                      }}
                    />
                  )}
                  {bucket.soberDays > 0 && (
                    <div
                      className="w-full transition-[height] duration-500"
                      style={{
                        height: `${soberPct}%`,
                        minHeight: 3,
                        backgroundColor: color,
                        borderTopLeftRadius: relapseUnits > 0 ? 0 : 5,
                        borderTopRightRadius: relapseUnits > 0 ? 0 : 5,
                      }}
                    />
                  )}
                </div>
              </div>
              <div className="text-center leading-tight">
                <div className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                  {bucket.soberDays}
                </div>
                <div className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
          {t('Sober days')}
        </span>
        {totalRelapses > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-rose-500" />
            {t('Relapses')}
          </span>
        )}
      </div>
    </div>
  );
}

function AttemptHistory({
  color,
  attempts,
  bestMs,
  bestIndex,
  language,
  t,
}: {
  color: string;
  attempts: ReturnType<typeof buildAttempts>;
  bestMs: number;
  bestIndex: number;
  language: string;
  t: Translate;
}) {
  const ordered = attempts.map((attempt, index) => ({ attempt, index })).reverse();
  const shown = ordered.slice(0, 8);
  const hidden = ordered.length - shown.length;

  return (
    <div className="mt-4">
      <div className="space-y-3.5">
        {shown.map(({ attempt, index }) => {
          const isActive = attempt.active;
          const isBest = index === bestIndex && attempt.durationMs > 0;
          const percent = bestMs > 0
            ? Math.min(100, (attempt.durationMs / bestMs) * 100)
            : 0;
          const width = attempt.durationMs > 0 ? Math.max(4, percent) : 0;
          const value = attempt.durationMs >= DAY_MS
            ? t('{count} days', { count: Math.floor(attempt.durationMs / DAY_MS) })
            : formatStatDuration(attempt.durationMs, language);
          const range = `${formatLongDate(attempt.start, language)} — ${isActive ? t('Now') : formatLongDate(attempt.end, language)}`;
          return (
            <div
              key={`${index}-${attempt.start}-${attempt.end}`}
              className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:gap-4"
              title={range}
            >
              <div className="text-[11px] leading-tight text-slate-500 tabular-nums">
                {isActive ? t('Now') : formatShortDate(attempt.end, language)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="truncate font-medium">
                    {isActive ? t('Current streak') : t('Attempt {n}', { n: index + 1 })}
                  </span>
                  {isBest && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      <Trophy size={10} /> {t('Record')}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${width}%`,
                      backgroundColor: color,
                      opacity: isActive ? 1 : 0.55,
                    }}
                  />
                </div>
              </div>
              <div className="min-w-[3.75rem] text-end text-sm font-semibold tabular-nums">{value}</div>
            </div>
          );
        })}
      </div>

      {hidden > 0 && (
        <div className="mt-3 text-[11px] text-slate-500">{t('+ {count} more', { count: hidden })}</div>
      )}
    </div>
  );
}

function ReasonChips({ reasons, t }: { reasons: [string, number][]; t: Translate }) {
  return (
    <div className="mt-5 border-t border-slate-200/70 pt-4 dark:border-slate-800/70">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {t('Most common reasons')}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {reasons.map(([reason, count]) => (
          <span
            key={reason}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-1 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
          >
            <span className="max-w-[12rem] truncate">{reason}</span>
            <span className="font-semibold tabular-nums">×{count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
