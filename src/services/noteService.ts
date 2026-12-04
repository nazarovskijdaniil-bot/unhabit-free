import { db } from '../database/db';
import { noteRepository } from '../repositories/noteRepository';
import { eventRepository } from '../repositories/eventRepository';
import type { Note } from '../types';

export const noteService = {
  async list(habitId: string) { return noteRepository.getByHabit(habitId); },
  async create(input: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) {
    return db.transaction('rw', db.notes, db.events, async () => {
      const n = await noteRepository.create(input);
      await eventRepository.create({ habitId: n.habitId, type: 'note', timestamp: n.date, comment: n.content });
      return n;
    });
  },
  async update(id: string, patch: Partial<Note>) { return noteRepository.update(id, patch); },
  async remove(id: string) { return noteRepository.remove(id); },
};