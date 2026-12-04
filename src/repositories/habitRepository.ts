import { db } from '../database/db';
import type { Habit } from '../types';

// id generator
function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const habitRepository = {
  async getAll(): Promise<Habit[]> {
    return db.habits.orderBy('order').toArray();
  },
  async get(id: string): Promise<Habit | undefined> {
    return db.habits.get(id);
  },
  async create(data: Omit<Habit, 'id' | 'createdAt' | 'updatedAt'>): Promise<Habit> {
    const now = Date.now();
    const habit: Habit = { ...data, id: newId(), createdAt: now, updatedAt: now };
    await db.habits.add(habit);
    return habit;
  },
  async update(id: string, patch: Partial<Habit>): Promise<Habit | undefined> {
    const now = Date.now();
    await db.habits.update(id, { ...patch, updatedAt: now });
    return db.habits.get(id);
  },
  async remove(id: string): Promise<void> {
    await db.transaction('rw', db.habits, db.events, db.notes, db.achievements, async () => {
      await db.habits.delete(id);
      await db.events.where('habitId').equals(id).delete();
      await db.notes.where('habitId').equals(id).delete();
      await db.achievements.where('habitId').equals(id).delete();
    });
  },
  async archive(id: string, archived: boolean): Promise<void> {
    await db.habits.update(id, { archived, updatedAt: Date.now() });
  },
  async reorder(ids: string[]): Promise<void> {
    await db.transaction('rw', db.habits, async () => {
      for (let i = 0; i < ids.length; i++) {
        await db.habits.update(ids[i], { order: i });
      }
    });
  },
};