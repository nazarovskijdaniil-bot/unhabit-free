import Dexie, { type Table } from 'dexie';
import type { Habit, HabitEvent, Note, Achievement, AppSettings, BackupRecord } from '../types';

export class AppDB extends Dexie {
  habits!: Table<Habit, string>;
  events!: Table<HabitEvent, string>;
  notes!: Table<Note, string>;
  achievements!: Table<Achievement, string>;
  settings!: Table<AppSettings, string>;
  backups!: Table<BackupRecord, string>;

  constructor() {
    super('bhb');
    // v1 – initial schema
    this.version(1).stores({
      habits: 'id, name, archived, order, createdAt',
      events: 'id, habitId, type, timestamp, createdAt',
      notes: 'id, habitId, date, createdAt',
      achievements: 'id, habitId, goalDays, achievedAt',
      settings: 'id',
      backups: 'id, createdAt',
    });
    // v2 – add mood index on notes and updatedAt on habits (non-destructive)
    this.version(2).stores({
      habits: 'id, name, archived, order, createdAt, updatedAt',
      events: 'id, habitId, type, timestamp, createdAt',
      notes: 'id, habitId, date, mood, createdAt',
      achievements: 'id, habitId, goalDays, achievedAt',
      settings: 'id',
      backups: 'id, createdAt',
    }).upgrade(async (tx) => {
      await tx.table('habits').toCollection().modify((h: Habit) => {
        if (!h.updatedAt) h.updatedAt = h.createdAt ?? Date.now();
      });
    });
  }
}

export const db = new AppDB();

export async function ensureSettings(): Promise<AppSettings> {
  const s = await db.settings.get('app');
  if (s) return s;
  const def: AppSettings = { id: 'app', theme: 'system', language: 'en', transferEncryption: false };
  await db.settings.put(def);
  return def;
}