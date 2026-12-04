import { db } from '../database/db';
import type { HabitEvent } from '../types';

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const eventRepository = {
  async getByHabit(habitId: string): Promise<HabitEvent[]> {
    return db.events.where('habitId').equals(habitId).sortBy('timestamp');
  },
  async getAll(): Promise<HabitEvent[]> {
    return db.events.orderBy('timestamp').reverse().toArray();
  },
  async create(data: Omit<HabitEvent, 'id' | 'createdAt'>): Promise<HabitEvent> {
    const ev: HabitEvent = { ...data, id: newId(), createdAt: Date.now() };
    await db.events.add(ev);
    return ev;
  },
  async update(id: string, patch: Partial<HabitEvent>): Promise<void> {
    await db.events.update(id, patch);
  },
  async remove(id: string): Promise<void> {
    await db.events.delete(id);
  },
};