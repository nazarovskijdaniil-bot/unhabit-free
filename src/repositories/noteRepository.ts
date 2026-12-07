import { db } from '../database/db';
import type { Note } from '../types';

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const noteRepository = {
  async getByHabit(habitId: string): Promise<Note[]> {
    return db.notes.where('habitId').equals(habitId).sortBy('date');
  },
  async getAll(): Promise<Note[]> {
    return db.notes.orderBy('date').reverse().toArray();
  },
  async create(data: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): Promise<Note> {
    const now = Date.now();
    const n: Note = { ...data, id: newId(), createdAt: now, updatedAt: now };
    await db.notes.add(n);
    return n;
  },
  async update(id: string, patch: Partial<Note>): Promise<void> {
    await db.notes.update(id, { ...patch, updatedAt: Date.now() });
  },
  async remove(id: string): Promise<void> {
    await db.notes.delete(id);
  },
};