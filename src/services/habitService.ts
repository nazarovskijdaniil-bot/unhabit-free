import { db } from '../database/db';
import { habitRepository } from '../repositories/habitRepository';
import { eventRepository } from '../repositories/eventRepository';
import type { Habit } from '../types';

export const habitService = {
  async list() { return habitRepository.getAll(); },
  async get(id: string) { return habitRepository.get(id); },
  async create(input: Omit<Habit, 'id' | 'createdAt' | 'updatedAt'>) {
    return db.transaction('rw', db.habits, db.events, async () => {
      const h = await habitRepository.create(input);
      await eventRepository.create({ habitId: h.id, type: 'start', timestamp: h.startDate });
      return h;
    });
  },
  async update(id: string, patch: Partial<Habit>) { return habitRepository.update(id, patch); },
  async archive(id: string, archived: boolean) { return habitRepository.archive(id, archived); },
  async remove(id: string) { return habitRepository.remove(id); },
  async reorder(ids: string[]) { return habitRepository.reorder(ids); },
};