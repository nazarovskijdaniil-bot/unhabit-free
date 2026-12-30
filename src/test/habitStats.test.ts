import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  buildAttempts,
  buildCalendarGrid,
  buildMonthlyBuckets,
  buildSoberDayKeys,
  buildSoberIntervals,
} from '../utils/habitStats';

/** Local timestamp: month is 1-based for readability. */
function at(year: number, month: number, day: number, hour = 12): number {
  return new Date(year, month - 1, day, hour, 0, 0).getTime();
}

describe('habit statistics helpers', () => {
  it('builds a single active attempt when there are no relapses', () => {
    const start = at(2026, 1, 10, 9);
    const now = start + 5 * DAY_MS;
    const attempts = buildAttempts(start, [], now);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ durationMs: 5 * DAY_MS, start, end: now, active: true });
  });

  it('orders attempts chronologically and keeps durations from relapses', () => {
    const relapses = [
      { timestamp: at(2026, 1, 21), durationMs: 10 * DAY_MS },
      { timestamp: at(2026, 1, 11), durationMs: 10 * DAY_MS },
    ];
    const now = at(2026, 1, 26);
    const attempts = buildAttempts(at(2026, 1, 21), relapses, now);

    expect(attempts.map((attempt) => attempt.active)).toEqual([false, false, true]);
    expect(attempts[0].start).toBe(at(2026, 1, 1));
    expect(attempts[0].end).toBe(at(2026, 1, 11));
    expect(attempts[1].start).toBe(at(2026, 1, 11));
    expect(attempts[1].end).toBe(at(2026, 1, 21));
    expect(attempts[2]).toMatchObject({ start: at(2026, 1, 21), end: now, durationMs: 5 * DAY_MS });
  });

  it('counts sober calendar days and excludes relapse days', () => {
    const relapses = [{ timestamp: at(2026, 1, 6), durationMs: 5 * DAY_MS }];
    const attempts = buildAttempts(at(2026, 1, 6), relapses, at(2026, 1, 9));
    const intervals = buildSoberIntervals(attempts);
    expect(intervals).toHaveLength(2);

    const sober = buildSoberDayKeys(intervals, relapses);
    expect(sober.size).toBe(8);
    expect(sober.has('2026-01-01')).toBe(true);
    expect(sober.has('2026-01-05')).toBe(true);
    expect(sober.has('2026-01-06')).toBe(false);
    expect(sober.has('2026-01-07')).toBe(true);
    expect(sober.has('2026-01-09')).toBe(true);
  });

  it('drops zero-length attempts from sober intervals', () => {
    const attempts = buildAttempts(at(2026, 1, 5), [{ timestamp: at(2026, 1, 5), durationMs: 0 }], at(2026, 1, 6));
    const intervals = buildSoberIntervals(attempts);
    expect(intervals).toHaveLength(1);
    expect(intervals[0].start).toBe(at(2026, 1, 5));
  });

  it('builds a Monday-first heatmap grid ending on the current week', () => {
    const now = at(2026, 1, 15); // Thursday
    const relapses = [{ timestamp: at(2026, 1, 13), durationMs: 3 * DAY_MS }];
    const attempts = buildAttempts(at(2026, 1, 13), relapses, now);
    const days = buildCalendarGrid(4, now, buildSoberIntervals(attempts), relapses);

    expect(days).toHaveLength(28);
    expect(days[0].key).toBe('2025-12-22');
    expect(new Date(days[0].timestamp).getDay()).toBe(1);
    expect(days[days.length - 1].key).toBe('2026-01-18');

    const today = days.filter((day) => day.isToday);
    expect(today).toHaveLength(1);
    expect(today[0].key).toBe('2026-01-15');

    expect(days.filter((day) => day.status === 'future')).toHaveLength(3);
    expect(days.find((day) => day.key === '2026-01-13')?.status).toBe('relapse');
    expect(days.find((day) => day.key === '2026-01-10')?.status).toBe('sober');
    expect(days.find((day) => day.key === '2026-01-14')?.status).toBe('sober');
    expect(days.find((day) => day.key === '2026-01-09')?.status).toBe('before');
    expect(days.filter((day) => day.status === 'sober')).toHaveLength(5);
  });

  it('aggregates sober days and relapses per calendar month', () => {
    const now = at(2026, 3, 15);
    const noRelapse = buildAttempts(at(2026, 2, 10), [], now);
    const buckets = buildMonthlyBuckets(3, now, buildSoberIntervals(noRelapse), []);
    expect(buckets.map((bucket) => bucket.month)).toEqual([0, 1, 2]);
    expect(buckets[0]).toMatchObject({ soberDays: 0, daysInMonth: 31, relapses: 0 });
    expect(buckets[1]).toMatchObject({ soberDays: 19, daysInMonth: 28, relapses: 0 });
    expect(buckets[2]).toMatchObject({ soberDays: 15, daysInMonth: 31, relapses: 0 });

    const relapses = [{ timestamp: at(2026, 3, 10), durationMs: 28 * DAY_MS }];
    const withRelapse = buildAttempts(at(2026, 3, 10), relapses, now);
    const withRelapseBuckets = buildMonthlyBuckets(3, now, buildSoberIntervals(withRelapse), relapses);
    expect(withRelapseBuckets[2]).toMatchObject({ soberDays: 14, relapses: 1 });
  });

  it('knows the number of days in February of a leap year', () => {
    const now = at(2024, 2, 20);
    const buckets = buildMonthlyBuckets(1, now, [], []);
    expect(buckets).toHaveLength(1);
    expect(buckets[0]).toMatchObject({ year: 2024, month: 1, daysInMonth: 29, soberDays: 0 });
  });
});
