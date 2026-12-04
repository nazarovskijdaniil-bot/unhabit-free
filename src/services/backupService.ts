import { db } from '../database/db';
import { transferService } from './transferService';

export const backupService = {
  async create(note?: string): Promise<string> {
    const code = await transferService.exportCode();
    const id = crypto.randomUUID();
    await db.backups.add({ id, createdAt: Date.now(), data: code, note });
    return id;
  },
  async list() { return db.backups.orderBy('createdAt').reverse().toArray(); },
  async restore(id: string): Promise<void> {
    const b = await db.backups.get(id);
    if (!b) throw new Error('Backup not found');
    const payload = await transferService.parseCode(b.data);
    await transferService.importData(payload, 'replace');
  },
  async remove(id: string) { await db.backups.delete(id); },
  async downloadAll() {
    const code = await transferService.exportCode();
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bad-habit-break-backup-${Date.now()}.hbt`;
    a.click();
    URL.revokeObjectURL(url);
  },
};