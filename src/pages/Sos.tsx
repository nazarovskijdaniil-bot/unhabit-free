import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { formatCompact } from '../utils/format';
import { resolveColor } from '../utils/colors';
import { goalService } from '../services/goalService';
import { BreathingModal } from '../components/BreathingModal';

const MOTIVATIONS = [
  { title: 'sos.m1.title', body: 'sos.m1.body' },
  { title: 'sos.m2.title', body: 'sos.m2.body' },
  { title: 'sos.m3.title', body: 'sos.m3.body' },
  { title: 'sos.m4.title', body: 'sos.m4.body' },
  { title: 'sos.m5.title', body: 'sos.m5.body' },
];

const LAST_QUOTE_KEY = 'unhabit-last-motivation';

const TIPS = [
  { key: 'Drink a glass of water.', Icon: Droplets },
  { key: 'Step outside for five minutes.', Icon: Footprints },
  { key: 'Message someone you trust.', Icon: MessageCircle },
];

function readLastQuote(): number {
  try {
    const raw = sessionStorage.getItem(LAST_QUOTE_KEY);
    return raw === null ? -1 : Number(raw);
  } catch {
    return -1;
  }
}

function chooseQuote(exclude = -1): number {
  let next = Math.floor(Math.random() * MOTIVATIONS.length);
  while (next === exclude) next = Math.floor(Math.random() * MOTIVATIONS.length);
  return next;
}

function rememberQuote(index: number) {
  try {
    sessionStorage.setItem(LAST_QUOTE_KEY, String(index));
  } catch {
    // Ignore unavailable storage.
  }
}

export function Sos() {
  const { t } = useI18n();
  const habits = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const [now, setNow] = useState(() => Date.now());
  const [breathingOpen, setBreathingOpen] = useState(false);
  const breatheButtonRef = useRef<HTMLButtonElement>(null);
  const [quoteIndex, setQuoteIndex] = useState(() => {
    const next = chooseQuote(readLastQuote());
    rememberQuote(next);
    return next;
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeHabits = habits
    .filter((habit) => !habit.archived && habit.startDate <= now)
    .map((habit) => ({ ...habit, streakMs: now - habit.startDate }))
    .sort((a, b) => b.streakMs - a.streakMs);

  const top = activeHabits[0];
  const topColor = top ? resolveColor(top.color) : null;
  const topGoal = top ? goalService.goalsFor(top.streakMs / 86_400_000, top.goalDays) : null;
  const others = activeHabits.slice(1, 5);
  const reasons = activeHabits.filter((habit) => habit.description?.trim()).slice(0, 2);
  const motivation = MOTIVATIONS[quoteIndex];

  function pickAnotherQuote() {
    setQuoteIndex((current) => {
      const next = chooseQuote(current);
      rememberQuote(next);
      return next;
    });
  }

  function closeBreathing() {
    setBreathingOpen(false);
    window.requestAnimationFrame(() => breatheButtonRef.current?.focus());
  }

  return (
    <div className="max-w-2xl space-y-4">
      <section className="relative overflow-hidden rounded-3xl border border-brand-400/25 bg-gradient-to-br from-brand-400/20 via-white/70 to-teal-400/10 p-5 shadow-[0_24px_60px_-36px_rgba(7,12,8,0.45)] dark:from-brand-400/10 dark:via-slate-900/70 dark:to-teal-400/5 sm:p-7">
        <div className="pointer-events-none absolute -end-14 -top-20 h-56 w-56 rounded-full bg-brand-400/25 blur-3xl" />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-800 ring-1 ring-brand-400/25 dark:bg-slate-950/45 dark:text-brand-300">
          <HeartPulse size={13} />
          SOS
        </span>
        <h1 className="relative mt-3 max-w-lg font-brand text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("The urge doesn't run you.")}
        </h1>
        <p className="relative mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('Five minutes of weakness is not worth what you are building.')}
        </p>
        <div className="relative mt-5">
          <button type="button" ref={breatheButtonRef} onClick={() => setBreathingOpen(true)} className="btn-primary">
            <Wind size={17} />
            {t('Breathe')}
          </button>
        </div>
      </section>

      {top && topColor && topGoal && (
        <section className="card p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400/15 text-brand-700 dark:text-brand-300">
              <Flame size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="section-title">{t('Your progress')}</h2>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t('You have already stayed strong for {value}.', { value: formatCompact(top.streakMs) })}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <Link
              to={`/habit/${top.id}`}
              className="flex min-w-0 items-center gap-1 text-lg font-semibold tracking-tight transition hover:opacity-80"
              style={{ color: topColor.bg }}
            >
              <span className="truncate">{top.name}</span>
              <ChevronRight size={17} className="shrink-0 opacity-70" />
            </Link>
            <span className="shrink-0 rounded-full bg-rose-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-300">
              {t("Don't throw it away.")}
            </span>
          </div>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${Math.min(100, Math.max(0, topGoal.percent))}%`, backgroundColor: topColor.bg }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500">
            {t('Next goal: {goal} · {percent}%', { goal: topGoal.next, percent: Math.round(topGoal.percent) })}
          </div>

          {others.length > 0 && (
            <div className="mt-4 border-t border-slate-200/70 pt-3 dark:border-slate-800/70">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{t('Current streak')}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {others.map((habit) => {
                  const color = resolveColor(habit.color);
                  return (
                    <Link
                      key={habit.id}
                      to={`/habit/${habit.id}`}
                      className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/70 px-2.5 py-1 text-xs dark:border-slate-800/70 dark:bg-slate-900/50"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color.bg }} />
                      <span className="max-w-[9rem] truncate font-medium" style={{ color: color.bg }}>{habit.name}</span>
                      <span className="shrink-0 tabular-nums text-slate-400">{formatCompact(habit.streakMs)}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400/15 text-brand-700 dark:text-brand-300">
            <Sparkles size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="section-title">{t('Motivation')}</h2>
          </div>
          <button
            type="button"
            onClick={pickAnotherQuote}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-400/10 dark:text-brand-300"
          >
            <RefreshCw size={13} />
            {t('Another thought')}
          </button>
        </div>

        <div className="relative mt-5 overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4 dark:border-slate-800/70 dark:bg-slate-950/40">
          <span aria-hidden="true" className="absolute -top-2 start-2 font-brand text-5xl leading-none text-brand-400/50">“</span>
          <div key={quoteIndex} className="quote-enter relative pt-3">
            <h3 className="font-brand text-lg font-semibold leading-snug tracking-tight text-slate-900 dark:text-white">
              {t(motivation.title)}
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t(motivation.body)}
            </p>
          </div>
        </div>

        {reasons.length > 0 && (
          <div className="mt-5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              <HeartPulse size={13} />
              {t('Remember why you started.')}
            </div>
            <div className="mt-2 grid gap-2">
              {reasons.map((habit) => {
                const color = resolveColor(habit.color);
                return (
                  <div key={habit.id} className="rounded-2xl border border-slate-200/70 bg-white/60 p-3 dark:border-slate-800/70 dark:bg-slate-900/40">
                    <p className="line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      “{habit.description}”
                    </p>
                    <div className="mt-1.5 text-[11px] font-semibold" style={{ color: color.bg }}>
                      {habit.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 border-t border-slate-200/70 pt-4 dark:border-slate-800/70">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            <Zap size={13} />
            {t('What helps right now')}
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {TIPS.map((tip) => (
              <div key={tip.key} className="flex items-center gap-2.5 rounded-2xl bg-slate-50/90 px-3 py-2.5 dark:bg-slate-950/40">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm dark:bg-slate-900 dark:text-brand-300">
                  <tip.Icon size={15} />
                </span>
                <span className="text-xs font-medium leading-snug text-slate-600 dark:text-slate-300">{t(tip.key)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {breathingOpen && <BreathingModal onClose={closeBreathing} />}
    </div>
  );
}
