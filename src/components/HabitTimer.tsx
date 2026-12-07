import { pad } from '../utils/format';

interface HabitTimerProps {
  years: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  color: string;
  soft: string;
  percent: number;
  variant?: 'card' | 'detail';
}

function TimeChip({ hours, minutes, seconds, soft, large = false }: { hours: number; minutes: number; seconds: number; soft: string; large?: boolean }) {
  return (
    <div
      className={`flex items-center tabular-nums font-semibold tracking-tight text-slate-700 dark:text-slate-200 ${large ? 'text-sm px-2.5 py-1.5 rounded-xl' : 'text-[13px] px-2 py-1 rounded-lg'}`}
      style={{ backgroundColor: soft }}
    >
      <span>{pad(hours)}</span>
      <span className="px-0.5 text-slate-400 dark:text-slate-500">:</span>
      <span>{pad(minutes)}</span>
      <span className="px-0.5 text-slate-400 dark:text-slate-500">:</span>
      <span>{pad(seconds)}</span>
    </div>
  );
}

/**
 * A compact, premium-looking streak timer.
 * Big days/years value + a tinted HH:MM:SS chip.
 */
export function HabitTimer({ years, days, hours, minutes, seconds, color, soft, percent, variant = 'card' }: HabitTimerProps) {
  const hasYears = years > 0;
  const ringValue = hasYears ? years : days;
  const detailUnit = hasYears ? 'y' : 'd';
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  if (variant === 'detail') {
    return (
      <div className="flex flex-col items-center gap-2.5">
        <div className="flex items-baseline gap-1.5" style={{ color }}>
          <span className="text-4xl font-semibold tracking-tight tabular-nums leading-none">{ringValue}</span>
          <span className="text-sm font-semibold tracking-tight opacity-75">{detailUnit}</span>
          {hasYears && (
            <span className="ms-1.5 text-xl font-semibold tracking-tight tabular-nums opacity-85">
              {days}
              <span className="ms-0.5 text-[10px] font-semibold tracking-tight opacity-75">d</span>
            </span>
          )}
        </div>
        <TimeChip hours={hours} minutes={minutes} seconds={seconds} soft={soft} large />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <TimeChip hours={hours} minutes={minutes} seconds={seconds} soft={soft} large />
      <div className="relative w-9 h-9 shrink-0">
        <svg viewBox="0 0 36 36" className="w-9 h-9 -rotate-90">
          <circle cx="18" cy="18" r={radius} fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-200 dark:text-slate-800" />
          <circle
            cx="18"
            cy="18"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex items-baseline gap-0.5">
            <span className="text-sm font-bold leading-none tracking-tight tabular-nums text-slate-900 dark:text-white">{ringValue}</span>
            {hasYears && <span className="text-[7px] font-semibold text-slate-500">y</span>}
          </span>
        </div>
      </div>
    </div>
  );
}