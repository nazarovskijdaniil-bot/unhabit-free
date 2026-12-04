import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../database/db';
import { habitService } from '../services/habitService';
import { relapseService } from '../services/relapseService';
import { noteService } from '../services/noteService';
import { goalService } from '../services/goalService';
import { statisticsService } from '../services/statisticsService';
import { transferService } from '../services/transferService';
import { formatDuration } from '../utils/format';
import { achievementRepository } from '../repositories/achievementRepository';

async function clearDb() {
  await db.habits.clear();
  await db.events.clear();
  await db.notes.clear();
  await db.achievements.clear();
  await db.settings.clear();
  await db.backups.clear();
}

function daysAgo(days: number) {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

describe('habit lifecycle', () => {
  beforeEach(clearDb);

  it('creates a habit and persists it', async () => {
    const habit = await habitService.create({
      name: 'Smoking', icon: 'cigarette', color: 'indigo',
      startDate: Date.now(), archived: false, order: 1,
    });
    const stored = await db.habits.get(habit.id);
    expect(stored?.name).toBe('Smoking');
    const events = await db.events.where('habitId').equals(habit.id).toArray();
    expect(events.some((e) => e.type === 'start')).toBe(true);
  });

  it('edits, archives and restores a habit', async () => {
    const habit = await habitService.create({ name: 'Sugar', icon: 'candy', color: 'pink', startDate: Date.now(), archived: false, order: 1 });
    await habitService.update(habit.id, { name: 'Sugar free' });
    expect((await db.habits.get(habit.id))?.name).toBe('Sugar free');
    await habitService.archive(habit.id, true);
    expect((await db.habits.get(habit.id))?.archived).toBe(true);
    await habitService.archive(habit.id, false);
    expect((await db.habits.get(habit.id))?.archived).toBe(false);
  });

  it('deletes a habit together with its history', async () => {
    const habit = await habitService.create({ name: 'Vaping', icon: 'bolt', color: 'blue', startDate: Date.now(), archived: false, order: 1 });
    await noteService.create({ habitId: habit.id, content: 'note', date: Date.now() });
    await habitService.remove(habit.id);
    expect(await db.habits.get(habit.id)).toBeUndefined();
    expect(await db.events.where('habitId').equals(habit.id).count()).toBe(0);
    expect(await db.notes.where('habitId').equals(habit.id).count()).toBe(0);
  });

  it('supports a future start date', async () => {
    const future = Date.now() + 3 * 24 * 60 * 60 * 1000;
    const habit = await habitService.create({ name: 'Future', icon: 'heart', color: 'green', startDate: future, archived: false, order: 1 });
    const stored = await db.habits.get(habit.id);
    expect((stored?.startDate ?? 0) > Date.now()).toBe(true);
  });
});

describe('timer', () => {
  it('formats durations correctly', () => {
    const d = formatDuration((365 + 2) * 86400000 + 3 * 3600000 + 4 * 60000 + 5000);
    expect(d.years).toBe(1);
    expect(d.days).toBe(2);
    expect(d.hours).toBe(3);
    expect(d.minutes).toBe(4);
    expect(d.seconds).toBe(5);
  });

  it('computes live streak from start timestamp (survives reload)', async () => {
    const habit = await habitService.create({ name: 'Game', icon: 'gamepad', color: 'violet', startDate: daysAgo(2), archived: false, order: 1 });
    // Re-read from DB to simulate a reload.
    const stored = await db.habits.get(habit.id);
    const now = Date.now();
    const streak = now - stored!.startDate;
    expect(streak).toBeGreaterThan(1.9 * 86400000);
    expect(streak).toBeLessThan(2.1 * 86400000);
  });
});

describe('relapses', () => {
  beforeEach(clearDb);

  it('records a relapse, resets streak and increments attempts', async () => {
    const start = daysAgo(10);
    const habit = await habitService.create({ name: 'Alcohol', icon: 'wine', color: 'red', startDate: start, archived: false, order: 1 });
    await relapseService.relapse({ habitId: habit.id, timestamp: Date.now(), reason: 'party', mood: 2, comment: 'oops' });
    const stored = await db.habits.get(habit.id);
    expect(stored?.startDate).toBeGreaterThan(start);
    const relapses = (await db.events.where('habitId').equals(habit.id).toArray()).filter((e) => e.type === 'relapse');
    expect(relapses).toHaveLength(1);
    expect(relapses[0].durationMs).toBeGreaterThan(9 * 86400000);
    expect(relapses[0].reason).toBe('party');
    const stats = await statisticsService.compute(habit.id);
    expect(stats.attempts).toBe(2);
    expect(stats.relapses).toBe(1);
  });

  it('supports backdated relapses', async () => {
    const start = daysAgo(20);
    const habit = await habitService.create({ name: 'Coffee', icon: 'coffee', color: 'amber', startDate: start, archived: false, order: 1 });
    const backdated = daysAgo(15);
    await relapseService.relapse({ habitId: habit.id, timestamp: backdated });
    const stored = await db.habits.get(habit.id);
    expect(stored?.startDate).toBe(backdated);
  });

  it('creates a record event when a streak beats the previous best', async () => {
    const habit = await habitService.create({ name: 'Porn', icon: 'brain', color: 'rose', startDate: daysAgo(30), archived: false, order: 1 });
    await relapseService.relapse({ habitId: habit.id, timestamp: Date.now() });
    const records = (await db.events.where('habitId').equals(habit.id).toArray()).filter((e) => e.type === 'record');
    expect(records.length).toBe(1);
  });
});

describe('notes', () => {
  beforeEach(clearDb);

  it('creates, updates and deletes notes', async () => {
    const habit = await habitService.create({ name: 'Habit', icon: 'heart', color: 'teal', startDate: Date.now(), archived: false, order: 1 });
    const note = await noteService.create({ habitId: habit.id, content: 'first', mood: 3, date: Date.now() });
    await noteService.update(note.id, { content: 'edited' });
    expect((await db.notes.get(note.id))?.content).toBe('edited');
    await noteService.remove(note.id);
    expect(await db.notes.get(note.id)).toBeUndefined();
  });
});

describe('goals and achievements', () => {
  beforeEach(clearDb);

  it('awards each goal only once', async () => {
    const habit = await habitService.create({ name: 'Habit', icon: 'heart', color: 'teal', startDate: daysAgo(8), archived: false, order: 1 });
    await goalService.evaluate(habit.id, 8 * 86400000);
    await goalService.evaluate(habit.id, 8 * 86400000);
    const list = await achievementRepository.getByHabit(habit.id);
    const oneDay = list.filter((a) => a.goalDays === 1);
    expect(oneDay).toHaveLength(1);
    expect(list.some((a) => a.goalDays === 7)).toBe(true);
    expect(list.some((a) => a.goalDays === 3)).toBe(true);
  });

  it('computes next goal and percent', () => {
    const g = goalService.goalsFor(3.5);
    expect(g.current).toBe(3);
    expect(g.next).toBe(7);
    expect(g.percent).toBeGreaterThan(0);
    expect(g.percent).toBeLessThan(100);
  });
});

describe('statistics', () => {
  beforeEach(clearDb);

  it('computes real aggregates', async () => {
    const habit = await habitService.create({ name: 'Habit', icon: 'heart', color: 'teal', startDate: daysAgo(10), archived: false, order: 1 });
    await relapseService.relapse({ habitId: habit.id, timestamp: daysAgo(4) });
    const stats = await statisticsService.compute(habit.id);
    expect(stats.relapses).toBe(1);
    expect(stats.attempts).toBe(2);
    expect(stats.bestStreakMs).toBeGreaterThan(5 * 86400000);
    expect(stats.totalSoberMs).toBeGreaterThan(9 * 86400000);
  });
});

describe('transfer', () => {
  beforeEach(clearDb);

  it('exports and imports a merge without duplicates', async () => {
    const habit = await habitService.create({ name: 'Habit', icon: 'heart', color: 'teal', startDate: Date.now(), archived: false, order: 1 });
    await noteService.create({ habitId: habit.id, content: 'note', date: Date.now() });
    const code = await transferService.exportCode();
    const payload = await transferService.parseCode(code);
    expect(payload.habits).toHaveLength(1);
    expect(payload.notes).toHaveLength(1);

    const res = await transferService.importData(payload, 'merge');
    expect(res.habits).toBe(0);
    expect(await db.habits.count()).toBe(1);
    expect(await db.notes.count()).toBe(1);
  });

  it('replaces data and creates an automatic backup', async () => {
    await habitService.create({ name: 'Old', icon: 'heart', color: 'teal', startDate: Date.now(), archived: false, order: 1 });
    const code = await transferService.exportCode();
    const payload = await transferService.parseCode(code);
    // add a new habit after export
    await habitService.create({ name: 'New', icon: 'heart', color: 'blue', startDate: Date.now(), archived: false, order: 2 });
    expect(await db.habits.count()).toBe(2);
    await transferService.importData(payload, 'replace');
    expect(await db.habits.count()).toBe(1);
    expect((await db.habits.toArray())[0].name).toBe('Old');
    expect(await db.backups.count()).toBeGreaterThan(0);
  });

  it('rejects corrupted codes', async () => {
    await expect(transferService.parseCode('HB1-not-a-real-code')).rejects.toThrow();
  });

  it('round-trips encrypted exports', async () => {
    await habitService.create({ name: 'Secret', icon: 'heart', color: 'teal', startDate: Date.now(), archived: false, order: 1 });
    const code = await transferService.exportCode('pass123');
    await expect(transferService.parseCode(code)).rejects.toThrow(/Password required/);
    await expect(transferService.parseCode(code, 'wrong')).rejects.toThrow(/Decryption failed/);
    const payload = await transferService.parseCode(code, 'pass123');
    expect(payload.habits[0].name).toBe('Secret');
  });
});