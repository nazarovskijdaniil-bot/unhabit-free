import { db } from '../database/db';
import type { Achievement } from '../types';

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const achievementRepository = {
  async getByHabit(habitId: string): Promise<Achievement[]> {
    return db.achievements.where('habitId').equals(habitId).toArray();
  },
  async getAll(): Promise<Achievement[]> {
    return db.achievements.toArray();
  },
  async has(habitId: string, goalDays: number): Promise<boolean> {
    const list = await db.achievements.where('habitId').equals(habitId).toArray();
    return list.some((a) => a.goalDays === goalDays);
  },
  async add(habitId: string, goalDays: number): Promise<Achievement> {
    const a: Achievement = { id: newId(), habitId, goalDays, achievedAt: Date.now(), notified: false };
    await db.achievements.add(a);
    return a;
  },
  async markNotified(id: string): Promise<void> {
    await db.achievements.update(id, { notified: true });
  },
};