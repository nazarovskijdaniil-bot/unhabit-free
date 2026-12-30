export const DAY_MS = 86_400_000;

export interface RelapseLike {
  timestamp: number;
  durationMs?: number;
}

export interface AttemptPoint {
  durationMs: number;
  start: number;
  end: number;
  active: boolean;
}

export interface SoberInterval {
  start: number;
  end: number;
}

export interface CalendarDay {
  key: string;
  timestamp: number;
  status: 'sober' | 'relapse' | 'before' | 'future';
  isToday: boolean;
}

export interface MonthBucket {
  year: number;
  month: number;
  soberDays: number;
  daysInMonth: number;
  relapses: number;
}

export function buildAttempts(
  habitStart: number,
  relapses: RelapseLike[],
  now: number,
): AttemptPoint[] {
  const sorted = [...relapses].sort((a, b) => a.timestamp - b.timestamp);
  const past: AttemptPoint[] = sorted.map((relapse) => {
    const durationMs = Math.max(0, relapse.durationMs ?? 0);
    return {
      durationMs,
      start: relapse.timestamp - durationMs,
      end: relapse.timestamp,
      active: false,
    };
  });
  const currentMs = habitStart <= now ? Math.max(0, now - habitStart) : 0;
  return [
    ...past,
    { durationMs: currentMs, start: habitStart, end: now, active: true },
  ];
}

export function buildSoberIntervals(attempts: AttemptPoint[]): SoberInterval[] {
  return attempts
    .filter((attempt) => attempt.durationMs > 0)
    .map((attempt) => ({ start: attempt.start, end: attempt.end }));
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function dayKeyFromParts(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

export function localDayKey(timestamp: number): string {
  const date = new Date(timestamp);
  return dayKeyFromParts(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfLocalDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function startOfWeekMonday(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  const offset = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - offset);
  return copy;
}

/** Calendar days that have at least some sober time and are not relapse days. */
export function buildSoberDayKeys(
  intervals: SoberInterval[],
  relapses: RelapseLike[],
): Set<string> {
  const relapseDays = new Set(relapses.map((relapse) => localDayKey(relapse.timestamp)));
  const soberDays = new Set<string>();
  for (const interval of intervals) {
    if (interval.end <= interval.start) continue;
    const cursor = new Date(startOfLocalDay(interval.start));
    const lastDay = startOfLocalDay(interval.end);
    while (cursor.getTime() <= lastDay) {
      const key = dayKeyFromParts(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      if (!relapseDays.has(key)) soberDays.add(key);
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return soberDays;
}

export function buildCalendarGrid(
  weeks: number,
  now: number,
  intervals: SoberInterval[],
  relapses: RelapseLike[],
): CalendarDay[] {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const todayTs = today.getTime();
  const soberDays = buildSoberDayKeys(intervals, relapses);
  const relapseDays = new Set(relapses.map((relapse) => localDayKey(relapse.timestamp)));

  const start = startOfWeekMonday(today);
  start.setDate(start.getDate() - (weeks - 1) * 7);

  const days: CalendarDay[] = [];
  const cursor = new Date(start);
  for (let i = 0; i < weeks * 7; i++) {
    const timestamp = cursor.getTime();
    const key = dayKeyFromParts(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    let status: CalendarDay['status'];
    if (timestamp > todayTs) status = 'future';
    else if (relapseDays.has(key)) status = 'relapse';
    else if (soberDays.has(key)) status = 'sober';
    else status = 'before';
    days.push({ key, timestamp, status, isToday: timestamp === todayTs });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function buildMonthlyBuckets(
  months: number,
  now: number,
  intervals: SoberInterval[],
  relapses: RelapseLike[],
): MonthBucket[] {
  const reference = new Date(now);
  const soberDays = buildSoberDayKeys(intervals, relapses);
  const buckets: MonthBucket[] = [];
  for (let offset = -(months - 1); offset <= 0; offset++) {
    const monthDate = new Date(reference.getFullYear(), reference.getMonth() + offset, 1);
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let soberCount = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      if (soberDays.has(dayKeyFromParts(year, month, day))) soberCount++;
    }
    const relapsesInMonth = relapses.filter((relapse) => {
      const date = new Date(relapse.timestamp);
      return date.getFullYear() === year && date.getMonth() === month;
    }).length;
    buckets.push({
      year,
      month,
      soberDays: soberCount,
      daysInMonth,
      relapses: relapsesInMonth,
    });
  }
  return buckets;
}
