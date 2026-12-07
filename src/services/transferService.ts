import { db } from '../database/db';
import { gzipSync, gunzipSync } from 'fflate';
import type { ExportPayload } from '../types';

const FORMAT = 'HB1';

function b64urlEncode(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str: string): Uint8Array {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function textEncode(s: string): Uint8Array { return new TextEncoder().encode(s); }
function textDecode(b: Uint8Array): string { return new TextDecoder().decode(b); }

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey('raw', textEncode(password) as any, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export interface TransferEnvelope {
  v: string;
  enc: boolean;
  salt?: string;
  iv?: string;
  data: string; // base64 of compressed (or encrypted) bytes
  hash: string; // sha256 of compressed bytes
}

export const transferService = {
  async collect(): Promise<ExportPayload> {
    const habits = await db.habits.toArray();
    const events = await db.events.toArray();
    const notes = await db.notes.toArray();
    const achievements = await db.achievements.toArray();
    const settings = (await db.settings.get('app')) ?? null;
    return { version: FORMAT, exportedAt: Date.now(), habits, events, notes, achievements, settings };
  },

  async exportCode(password?: string): Promise<string> {
    const payload = await this.collect();
    const json = JSON.stringify(payload);
    const compressed = gzipSync(textEncode(json));
    const hash = await sha256Hex(compressed);

    let dataBytes = compressed;
    let enc = false;
    let salt: string | undefined;
    let iv: string | undefined;
    if (password) {
      enc = true;
      const saltBytes = crypto.getRandomValues(new Uint8Array(16));
      const ivBytes = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(password, saltBytes);
      const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivBytes as any }, key, compressed as any);
      dataBytes = new Uint8Array(cipherBuf);
      salt = b64urlEncode(saltBytes);
      iv = b64urlEncode(ivBytes);
    }

    const env: TransferEnvelope = {
      v: FORMAT,
      enc,
      salt,
      iv,
      data: b64urlEncode(dataBytes),
      hash,
    };
    return FORMAT + '-' + b64urlEncode(textEncode(JSON.stringify(env)));
  },

  async exportFile(password?: string): Promise<Blob> {
    const code = await this.exportCode(password);
    return new Blob([code], { type: 'application/octet-stream' });
  },

  async parseCode(code: string, password?: string): Promise<ExportPayload> {
    code = code.trim();
    if (!code.startsWith(FORMAT + '-')) throw new Error('Invalid format prefix');
    const rest = code.slice(FORMAT.length + 1);
    const envJson = textDecode(b64urlDecode(rest));
    const env: TransferEnvelope = JSON.parse(envJson);
    if (env.v !== FORMAT) throw new Error('Unsupported version');

    let compressed: Uint8Array;
    const dataBytes = b64urlDecode(env.data);
    if (env.enc) {
      if (!password) throw new Error('Password required');
      if (!env.salt || !env.iv) throw new Error('Missing crypto params');
      const saltBytes = b64urlDecode(env.salt);
      const ivBytes = b64urlDecode(env.iv);
      const key = await deriveKey(password, saltBytes);
      let plainBuf: ArrayBuffer;
      try {
        plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBytes as any }, key, dataBytes as any);
      } catch {
        throw new Error('Decryption failed (wrong password?)');
      }
      compressed = new Uint8Array(plainBuf);
    } else {
      compressed = dataBytes;
    }

    const hash = await sha256Hex(compressed);
    if (hash !== env.hash) throw new Error('Integrity check failed');

    const json = textDecode(gunzipSync(compressed));
    const payload: ExportPayload = JSON.parse(json);
    if (payload.version !== FORMAT) throw new Error('Unsupported payload version');
    if (!Array.isArray(payload.habits) || !Array.isArray(payload.events) || !Array.isArray(payload.notes) || !Array.isArray(payload.achievements)) {
      throw new Error('Invalid payload structure');
    }
    return payload;
  },

  async parseFile(text: string, password?: string): Promise<ExportPayload> {
    return this.parseCode(text, password);
  },

  async importData(payload: ExportPayload, mode: 'replace' | 'merge'): Promise<{ habits: number; events: number; notes: number }> {
    if (mode === 'replace') {
      // backup current
      const backupCode = await this.exportCode();
      await db.backups.add({ id: crypto.randomUUID(), createdAt: Date.now(), data: backupCode, note: 'auto-before-import' });
      await db.transaction('rw', db.habits, db.events, db.notes, db.achievements, db.settings, async () => {
        await db.habits.clear();
        await db.events.clear();
        await db.notes.clear();
        await db.achievements.clear();
        // keep settings? replace with imported if present
        if (payload.settings) await db.settings.put(payload.settings);
      });
    }
    // insert with dedup by id for merge
    let hCount = 0, eCount = 0, nCount = 0;
    await db.transaction('rw', db.habits, db.events, db.notes, db.achievements, db.settings, async () => {
      for (const h of payload.habits) {
        const exists = await db.habits.get(h.id);
        if (!exists || mode === 'replace') {
          // in replace mode already cleared, just add
          if (mode === 'merge' && exists) continue;
          await db.habits.put(h);
          hCount++;
        }
      }
      for (const e of payload.events) {
        const exists = await db.events.get(e.id);
        if (mode === 'merge' && exists) continue;
        await db.events.put(e);
        eCount++;
      }
      for (const n of payload.notes) {
        const exists = await db.notes.get(n.id);
        if (mode === 'merge' && exists) continue;
        await db.notes.put(n);
        nCount++;
      }
      for (const a of payload.achievements) {
        const exists = await db.achievements.get(a.id);
        if (mode === 'merge' && exists) continue;
        await db.achievements.put(a);
      }
      if (mode === 'merge' && payload.settings) {
        const cur = await db.settings.get('app');
        if (!cur) await db.settings.put(payload.settings);
      }
    });
    return { habits: hCount, events: eCount, notes: nCount };
  },
};