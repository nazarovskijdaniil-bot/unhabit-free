import { useEffect, useRef, useState } from 'react';
import {
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wind,
} from 'lucide-react';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { db } from '../database/db';
import { formatCompact } from '../utils/format';

const QUOTES = [
  "This craving will pass. You don't have to give in.",
  'Every time you choose yourself, it gets easier.',
  'You have already come too far to go back.',
  'Your future self will thank you for this moment.',
];

const PHASE_MS = 4000;
const CYCLE_MS = PHASE_MS * 4;

const PHASES = [
  { key: 'Inhale' },
  { key: 'Hold' },
  { key: 'Exhale' },
  { key: 'Hold' },
];

const TIPS = [
  { key: 'Drink a glass of water.', Icon: Droplets },
  { key: 'Step outside for five minutes.', Icon: Footprints },
  { key: 'Message someone you trust.', Icon: MessageCircle },
];

const RING_RADIUS = 122;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function Sos() {
  const { t } = useI18n();
  const habits = useDexieQuery(() => db.habits.toArray(), []) ?? [];
  const [now, setNow] = useState(() => Date.now());
  const [quoteIndex, setQuoteIndex] = useState(() => Math.floor(Math.random() * QUOTES.length));
  const breathingRef = useRef<HTMLElement>(null);

  const [totalMs, setTotalMs] = useState(0);
  const [running, setRunning] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setTotalMs(Math.max(0, Date.now() - startedAt.current));
    }, 100);
    return () => window.clearInterval(timer);
  }, [running]);

  const bestMs = habits.reduce((best, habit) => {
    if (habit.archived || habit.startDate > now) return best;
    return Math.max(best, now - habit.startDate);
  }, 0);

  const hasStarted = totalMs > 0 || running;
  const cycle = Math.floor(totalMs / CYCLE_MS);
  const withinCycle = totalMs % CYCLE_MS;
  const phaseIndex = Math.min(3, Math.floor(withinCycle / PHASE_MS));
  const phaseElapsed = withinCycle - phaseIndex * PHASE_MS;
  const progress = phaseElapsed / PHASE_MS;
  const remainingMs = Math.max(0, PHASE_MS - phaseElapsed);
  const phase = PHASES[phaseIndex];
  const seconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const orbScale = !hasStarted
    ? 0.9
    : phaseIndex === 0
      ? 0.82 + 0.3 * progress
      : phaseIndex === 1
        ? 1.12
        : phaseIndex === 2
          ? 1.12 - 0.3 * progress
          : 0.82;

  function startBreathing() {
    startedAt.current = Date.now() - totalMs;
    setRunning(true);
  }

  function toggleBreathing() {
    if (running) {
      setRunning(false);
    } else {
      startBreathing();
    }
  }

  function resetBreathing() {
    setRunning(false);
    setTotalMs(0);
  }

  function pickAnotherQuote() {
    setQuoteIndex((current) => {
      let next = current;
      while (next === current) next = Math.floor(Math.random() * QUOTES.length);
      return next;
    });
  }

  function scrollToBreathing() {
    breathingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!running) startBreathing();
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
          {t('You are stronger than the urge.')}
        </h1>
        <p className="relative mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t('A craving is just a wave. Breathe through it and let it pass.')}
        </p>
        <div className="relative mt-5">
          <button type="button" onClick={scrollToBreathing} className="btn-primary">
            <Wind size={17} />
            {t('Breathe')}
          </button>
        </div>
      </section>

      {bestMs > 60_000 && (
        <div className="flex items-center gap-3 rounded-2xl border border-brand-400/25 bg-brand-400/10 px-4 py-3">
          <Flame size={19} className="shrink-0 text-brand-700 dark:text-brand-300" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {t('You have already stayed strong for {value}.', { value: formatCompact(bestMs) })}
          </p>
        </div>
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

        <blockquote className="relative mt-5 ps-4 text-lg font-medium leading-relaxed tracking-tight text-slate-800 dark:text-slate-100">
          <span aria-hidden="true" className="absolute -top-2 start-0 font-brand text-4xl leading-none text-brand-400/60">“</span>
          {t(QUOTES[quoteIndex])}
        </blockquote>

        <div className="mt-6 grid gap-2 sm:grid-cols-3">
          {TIPS.map((tip) => (
            <div key={tip.key} className="flex items-center gap-2.5 rounded-2xl bg-slate-50/90 px-3 py-2.5 dark:bg-slate-950/40">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm dark:bg-slate-900 dark:text-brand-300">
                <tip.Icon size={15} />
              </span>
              <span className="text-xs font-medium leading-snug text-slate-600 dark:text-slate-300">{t(tip.key)}</span>
            </div>
          ))}
        </div>
      </section>

      <section ref={breathingRef} className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/15 text-teal-700 dark:text-teal-300">
            <Wind size={18} />
          </span>
          <div>
            <h2 className="section-title">{t('Breathing practice')}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t('Box breathing: inhale 4 s, hold 4 s, exhale 4 s, hold 4 s.')}
            </p>
          </div>
        </div>

        <div className="relative mx-auto mt-2 flex aspect-square w-full max-w-[270px] items-center justify-center">
          <div className="pointer-events-none absolute h-48 w-48 rounded-full bg-brand-400/10 blur-3xl" />
          <svg viewBox="0 0 260 260" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="130" cy="130" r={RING_RADIUS} fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-200 dark:text-slate-800" />
            <circle
              cx="130"
              cy="130"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--color-brand-400)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              className="transition-[stroke-dashoffset] duration-100 ease-linear"
            />
          </svg>

          <div
            className="relative z-10 flex h-48 w-48 flex-col items-center justify-center rounded-full text-slate-950 shadow-[0_0_70px_-14px_rgba(163,255,18,0.8)] will-change-transform"
            style={{
              background: 'radial-gradient(circle at 35% 25%, #d4ff85, #a3ff12 45%, #73bd00)',
              transform: `scale(${orbScale})`,
              transition: 'transform 120ms linear',
            }}
          >
            {hasStarted ? (
              <>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-900/60">{t(phase.key)}</span>
                <span className="mt-1 text-5xl font-semibold leading-none tabular-nums">{seconds}</span>
              </>
            ) : (
              <>
                <Wind size={30} className="text-slate-900/70" />
                <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-900/60">{t('Breathe')}</span>
              </>
            )}
          </div>
        </div>

        <div className="sr-only" aria-live="polite">
          {hasStarted ? t(phase.key) : ''}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={toggleBreathing} className="btn-primary min-w-[8.5rem]">
            {running ? <Pause size={16} /> : <Play size={16} />}
            {running ? t('Pause') : hasStarted ? t('Resume') : t('Start')}
          </button>
          <button type="button" onClick={resetBreathing} className="btn-secondary">
            <RotateCcw size={16} />
            {t('Reset')}
          </button>
        </div>
        {hasStarted && (
          <div className="mt-2 text-center text-[11px] font-medium text-slate-400">
            {t('Cycles: {count}', { count: cycle })}
          </div>
        )}
      </section>
    </div>
  );
}
