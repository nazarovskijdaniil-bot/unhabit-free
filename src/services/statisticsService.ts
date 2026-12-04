import { eventRepository } from '../repositories/eventRepository';
import { habitRepository } from '../repositories/habitRepository';
import { achievementRepository } from '../repositories/achievementRepository';

export interface HabitStats {
  currentStreakMs: number;
  bestStreakMs: number;
  attempts: number;
  relapses: number;
  avgStreakMs: number;
  totalSoberMs: number;
  successfulDays: number;
  achievedGoals: number;
}

export const statisticsService = {
  async compute(habitId: string): Promise<HabitStats> {
    const habit = await habitRepository.get(habitId);
    if (!habit) {
      return { currentStreakMs: 0, bestStreakMs: 0, attempts: 0, relapses: 0, avgStreakMs: 0, totalSoberMs: 0, successfulDays: 0, achievedGoals: 0 };
    }
    const events = await eventRepository.getByHabit(habitId);
    const now = Date.now();
    const currentStreakMs = habit.startDate > now ? 0 : now - habit.startDate;
    const relapseEvents = events.filter((e) => e.type === 'relapse');
    const durations = relapseEvents.map((e) => e.durationMs ?? 0);
    const bestStreakMs = Math.max(currentStreakMs, ...durations, 0);
    const attempts = relapseEvents.length + 1;
    const relapses = relapseEvents.length;
    const allDurations = [...durations, currentStreakMs];
    const avgStreakMs = allDurations.length ? allDurations.reduce((a, b) => a + b, 0) / allDurations.length : 0;
    const totalSoberMs = allDurations.reduce((a, b) => a + b, 0);
    const successfulDays = Math.floor(totalSoberMs / (1000 * 60 * 60 * 24));
    const achieved = (await achievementRepository.getByHabit(habitId)).length;
    return { currentStreakMs, bestStreakMs, attempts, relapses, avgStreakMs, totalSoberMs, successfulDays, achievedGoals: achieved };
  },
  seriesData(events: any[]) {
    return events.filter((e) => e.type === 'relapse').map((e) => ({
      date: e.timestamp,
      duration: (e.durationMs ?? 0) / (1000 * 60 * 60 * 24),
    }));
  },
};