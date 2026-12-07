import { useEffect, useRef, useState } from 'react';
import { Hourglass, Pause, Play, RotateCcw, Wind, X } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';

const PHASE_MS = 4000;
const CYCLE_MS = PHASE_MS * 4;

const PHASES = [
  { key: 'Inhale' },
  { key: 'Hold' },
  { key: 'Exhale' },
  { key: 'Hold' },
];

const RING_RADIUS = 122;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface BreathingModalProps {
  onClose: () => void;
}

export function BreathingModal({ onClose }: BreathingModalProps) {
  const { t } = useI18n();
  const [preparing, setPreparing] = useState(true);
  const [running, setRunning] = useState(false);
  const [totalMs, setTotalMs] = useState(0);
  const [pulse, setPulse] = useState(0);
  const startedAt = useRef(0);
  const previousPhase = useRef(0);
  const previousCycle = useRef(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    dialogRef.current?.focus();
    const timer = window.setTimeout(() => {
      startedAt.current = Date.now();
      setPreparing(false);
      setRunning(true);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const main = document.querySelector<HTMLElement>('main.app-scroll');
    const previousOverflow = main?.style.overflowY ?? '';
    if (main) main.style.overflowY = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (main) main.style.overflowY = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (preparing || !running) return;
    if (!startedAt.current) startedAt.current = Date.now();
    const timer = window.setInterval(() => {
      setTotalMs(Math.max(0, Date.now() - startedAt.current));
    }, 100);
    return () => window.clearInterval(timer);
  }, [preparing, running]);

  const hasStarted = !preparing && (totalMs > 0 || running);
  const cycle = Math.floor(totalMs / CYCLE_MS);
  const withinCycle = totalMs % CYCLE_MS;
  const phaseIndex = Math.min(3, Math.floor(withinCycle / PHASE_MS));
  const phaseElapsed = withinCycle - phaseIndex * PHASE_MS;
  const progress = phaseElapsed / PHASE_MS;
  const remainingMs = Math.max(0, PHASE_MS - phaseElapsed);
  const phase = PHASES[phaseIndex];
  const seconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const orbScale = !hasStarted
    ? 0.8
    : phaseIndex === 0
      ? 0.8 + 0.34 * progress
      : phaseIndex === 1
        ? 1.14
        : phaseIndex === 2
          ? 1.14 - 0.34 * progress
          : 0.8;

  useEffect(() => {
    if (preparing || !hasStarted) {
      previousPhase.current = phaseIndex;
      previousCycle.current = cycle;
      return;
    }
    if (phaseIndex !== previousPhase.current || cycle !== previousCycle.current) {
      previousPhase.current = phaseIndex;
      previousCycle.current = cycle;
      setPulse((current) => current + 1);
    }
  }, [preparing, hasStarted, phaseIndex, cycle]);

  function startBreathing() {
    if (!startedAt.current) startedAt.current = Date.now();
    else startedAt.current = Date.now() - totalMs;
    setRunning(true);
  }

  function toggleBreathing() {
    if (running) setRunning(false);
    else startBreathing();
  }

  function resetBreathing() {
    setRunning(false);
    setTotalMs(0);
  }

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="breathing-modal-title"
        className="modal-card relative max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_30px_100px_-30px_rgba(7,12,8,0.7)] outline-none dark:border-slate-800/80 dark:bg-slate-950 sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute -top-24 start-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-brand-400/15 blur-3xl" />

        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="absolute end-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X size={18} />
        </button>

        <div className="relative flex items-start gap-3 pe-8">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/15 text-teal-700 dark:text-teal-300">
            <Wind size={18} />
          </span>
          <div>
            <h2 id="breathing-modal-title" className="section-title">{t('Breathing practice')}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t('Box breathing: inhale 4 s, hold 4 s, exhale 4 s, hold 4 s.')}
            </p>
          </div>
        </div>

        <div className="relative mx-auto mt-2 flex aspect-square w-full max-w-[270px] items-center justify-center">
          <div className="pointer-events-none absolute h-48 w-48 rounded-full bg-brand-400/10 blur-3xl" />
          {!preparing && pulse > 0 && (
            <span
              key={pulse}
              aria-hidden="true"
              className="breathing-pulse pointer-events-none absolute inset-0 z-0 m-auto h-56 w-56 rounded-full border border-brand-400/40"
            />
          )}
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
            {preparing ? (
              <>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-900/60">{t('Get ready')}</span>
                <span className="mt-1 text-5xl font-semibold leading-none tabular-nums">1</span>
              </>
            ) : hasStarted ? (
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
          {preparing ? '' : hasStarted ? t(phase.key) : ''}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={toggleBreathing}
            disabled={preparing}
            className="btn-primary min-w-[8.5rem] disabled:pointer-events-none disabled:opacity-50"
          >
            {preparing ? <Hourglass size={16} /> : running ? <Pause size={16} /> : <Play size={16} />}
            {preparing ? t('Get ready') : running ? t('Pause') : hasStarted ? t('Resume') : t('Start')}
          </button>
          <button type="button" onClick={resetBreathing} disabled={preparing} className="btn-secondary disabled:pointer-events-none disabled:opacity-50">
            <RotateCcw size={16} />
            {t('Reset')}
          </button>
        </div>
        {hasStarted && (
          <div className="mt-2 text-center text-[11px] font-medium text-slate-400">
            {t('Cycles: {count}', { count: cycle })}
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full text-center text-xs font-semibold text-slate-500 transition hover:text-slate-700 dark:hover:text-slate-300"
        >
          {t('Close')}
        </button>
      </div>
    </div>
  );
}
