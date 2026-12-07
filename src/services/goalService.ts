import { achievementRepository } from '../repositories/achievementRepository';
import { AUTO_GOALS_DAYS } from '../types';

export const goalService = {
  async evaluate(habitId: string, streakMs: number): Promise<string[]> {
    const streakDays = streakMs / (1000 * 60 * 60 * 24);
    const newly: string[] = [];
    for (const g of AUTO_GOALS_DAYS) {
      if (streakDays >= g) {
        const exists = await achievementRepository.has(habitId, g);
        if (!exists) {
          await achievementRepository.add(habitId, g);
          newly.push(String(g));
        }
      }
    }
    return newly;
  },
  goalsFor(streakDays: number, customGoal?: number): { current: number; next: number; percent: number } {
    const all = [...AUTO_GOALS_DAYS];
    if (customGoal && !all.includes(customGoal)) all.push(customGoal);
    all.sort((a, b) => a - b);
    let current = 0;
    let next = all[0];
    for (const g of all) {
      if (streakDays >= g) { current = g; }
      else { next = g; break; }
    }
    if (streakDays >= all[all.length - 1]) { current = all[all.length - 1]; next = all[all.length - 1]; }
    const span = next - current;
    const percent = span > 0 ? Math.min(100, ((streakDays - current) / span) * 100) : 100;
    return { current, next, percent };
  },
};