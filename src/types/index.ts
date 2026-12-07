export type HabitColorPreset =
  | 'red' | 'orange' | 'amber' | 'yellow' | 'lime' | 'green'
  | 'teal' | 'cyan' | 'blue' | 'indigo' | 'violet' | 'pink' | 'rose' | 'slate';

/** A preset name or any valid #RRGGBB colour chosen by the user. */
export type HabitColor = HabitColorPreset | `#${string}`;

export type HabitIcon =
  | 'brand'
  | 'cigarette' | 'wine' | 'coffee' | 'gamepad' | 'smartphone' | 'candy'
  | 'dice' | 'tv' | 'pill' | 'shopping' | 'chat' | 'heart' | 'brain' | 'bolt';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  icon: HabitIcon;
  /** Optional custom emoji or text symbol chosen by the user. */
  symbol?: string;
  color: HabitColor;
  startDate: number; // timestamp ms
  goalDays?: number; // custom goal; undefined = auto
  archived: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export type EventType = 'relapse' | 'record' | 'note' | 'start';

export interface HabitEvent {
  id: string;
  habitId: string;
  type: EventType;
  timestamp: number; // when event occurred
  durationMs?: number; // duration of previous streak (for relapse/record)
  reason?: string;
  mood?: number; // 1-5
  comment?: string;
  createdAt: number;
}

export interface Note {
  id: string;
  habitId: string;
  content: string;
  mood?: number;
  date: number; // timestamp
  eventId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Achievement {
  id: string;
  habitId: string;
  goalDays: number;
  achievedAt: number;
  notified: boolean;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  id: 'app';
  theme: ThemeMode;
  language: string;
  transferEncryption: boolean;
  lastBackupAt?: number;
}

export interface BackupRecord {
  id: string;
  createdAt: number;
  data: string; // compressed json
  note?: string;
}

export interface ExportPayload {
  version: string; // 'HB1'
  exportedAt: number;
  habits: Habit[];
  events: HabitEvent[];
  notes: Note[];
  achievements: Achievement[];
  settings: AppSettings | null;
}

export const GOAL_PRESETS = [1, 3, 7, 14, 30, 60, 90, 180, 365, 730, 1825] as const; // days
export const AUTO_GOALS_DAYS = [1, 3, 7, 14, 30, 60, 90, 180, 365, 730, 1825];