import { db } from '../database/db';
import { habitRepository } from '../repositories/habitRepository';
import { eventRepository } from '../repositories/eventRepository';
import { goalService } from './goalService';

export const relapseService = {
  async relapse(params: {
    habitId: string;
    timestamp: number;
    reason?: string;
    mood?: number;
    comment?: string;
  }): Promise<void> {
    await db.transaction('rw', db.habits, db.events, db.achievements, async () => {
      const habit = await habitRepository.get(params.habitId);
      if (!habit) throw new Error('Habit not found');

      const seriesStart = habit.startDate;
      const prevDuration = Math.max(0, params.timestamp - seriesStart);

      await eventRepository.create({
        habitId: habit.id,
        type: 'relapse',
        timestamp: params.timestamp,
        durationMs: prevDuration,
        reason: params.reason,
        mood: params.mood,
        comment: params.comment,
      });

      const events = await eventRepository.getByHabit(habit.id);
      const prevBest = events
        .filter((e) => e.type !== 'relapse' || e.timestamp !== params.timestamp)
        .reduce((m, e) => Math.max(m, e.durationMs ?? 0), 0);

      if (prevDuration > prevBest && prevDuration > 0) {
        await eventRepository.create({
          habitId: habit.id,
          type: 'record',
          timestamp: params.timestamp,
          durationMs: prevDuration,
          comment: 'New record',
        });
      }

      await habitRepository.update(habit.id, { startDate: params.timestamp });
      await goalService.evaluate(habit.id, prevDuration);
    });
  },
};