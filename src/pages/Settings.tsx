import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { useTheme } from '../hooks/useTheme';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useDexieQuery } from '../hooks/useDexieQuery';
import { useI18n } from '../hooks/useI18n';
import { transferService } from '../services/transferService';
import { backupService } from '../services/backupService';
import { db } from '../database/db';
import { Download, Upload, Copy, Check, Smartphone, Trash2, RotateCcw, Save, Languages } from 'lucide-react';
import { LANGUAGES } from '../i18n/languages';
import type { LanguageCode } from '../i18n/languages';

export function Settings() {
  useTheme();
  const { t, language, setLanguage, formatDate } = useI18n();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const { canInstall, installed, install } = useInstallPrompt();

  const backups = useDexieQuery(() => db.backups.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const habitCount = useDexieQuery(() => db.habits.count(), []) ?? 0;
  const eventCount = useDexieQuery(() => db.events.count(), []) ?? 0;
  const noteCount = useDexieQuery(() => db.notes.count(), []) ?? 0;

  const [genCode, setGenCode] = useState('');
  const [password, setPassword] = useState('');
  const [useEnc, setUseEnc] = useState(false);
  const [mode, setMode] = useState<'replace' | 'merge'>('merge');
  const [preview, setPreview] = useState<any>(null);
  const [importText, setImportText] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  function changeLanguage(code: LanguageCode) {
    setLanguage(code);
    db.settings.update('app', { language: code });
  }

  async function generate() {
    try {
      const c = await transferService.exportCode(useEnc ? password : undefined);
      setGenCode(c);
      setMsg(t('Transfer code generated.'));
    } catch (e: any) { setMsg(t(e.message || 'Export failed')); }
  }

  async function copyCode() {
    await navigator.clipboard.writeText(genCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function shareCode() {
    if (navigator.share) {
      try { await navigator.share({ title: 'Bad Habit Break backup', text: genCode }); } catch { /* cancelled */ }
    } else {
      await copyCode();
    }
  }

  async function previewImport() {
    try {
      const payload = await transferService.parseCode(importText, useEnc ? password : undefined);
      setPreview(payload);
      setMsg('');
    } catch (e: any) {
      setMsg(t(e.message || 'Invalid code'));
      setPreview(null);
    }
  }

  async function doImport() {
    if (!preview) return;
    try {
      const res = await transferService.importData(preview, mode);
      setMsg(t('Imported {habits} habits, {events} events, {notes} notes.', res));
      setPreview(null);
      setImportText('');
    } catch (e: any) {
      setMsg(t(e.message || 'Import failed'));
    }
  }

  async function downloadFile() {
    try {
      const blob = await transferService.exportFile(useEnc ? password : undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bad-habit-break-${Date.now()}.hbt`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg(t('Backup file downloaded.'));
    } catch (e: any) { setMsg(t(e.message || 'Download failed')); }
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    try {
      const payload = await transferService.parseFile(text, useEnc ? password : undefined);
      setPreview(payload);
      setImportText(text);
      setMsg(t('File loaded. Preview below.'));
    } catch (err: any) {
      setMsg(t(err.message || 'Invalid file'));
    }
  }

  async function createSnapshot() {
    await backupService.create('manual');
    setMsg(t('Local snapshot created.'));
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">{t('Settings')}</h1>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold flex items-center gap-2"><Languages size={16} /> {t('Language')}</h2>
        <p className="text-xs text-slate-500">{t('Interface language')}</p>
        <select aria-label={t('Interface language')} value={language} onChange={(e) => changeLanguage(e.target.value as LanguageCode)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name} — {l.english}</option>)}
        </select>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold">{t('Theme')}</h2>
        <div className="flex gap-2 flex-wrap">
          {(['system', 'light', 'dark'] as const).map((th) => (
            <button key={th} onClick={() => { setTheme(th); db.settings.update('app', { theme: th }); }} className={`px-4 py-2 rounded-xl text-sm font-medium ${theme === th ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>
              {t(th === 'system' ? 'System' : th === 'light' ? 'Light' : 'Dark')}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold flex items-center gap-2"><Smartphone size={16} /> {t('Install App')}</h2>
        {installed ? (
          <p className="text-sm text-emerald-600">{t('App is installed and running in standalone mode.')}</p>
        ) : canInstall ? (
          <button onClick={install} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('Install Bad Habit Break')}</button>
        ) : (
          <p className="text-sm text-slate-500">{t('Use your browser menu → “Add to Home Screen”. The app works offline after the first load.')}</p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold">{t('Optional Encryption (AES-256-GCM)')}</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={useEnc} onChange={(e) => setUseEnc(e.target.checked)} />
          {t('Encrypt export with a password')}
        </label>
        {useEnc && (
          <input aria-label={t('Password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('Password')} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold">{t('Transfer Code (HB1)')}</h2>
        <p className="text-xs text-slate-500">{t('A snapshot of your data that you can share through any messenger.')}</p>
        <button onClick={generate} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">{t('Generate Code')}</button>
        {genCode && (
          <div className="space-y-2">
            <textarea aria-label={t('Transfer Code (HB1)')} readOnly value={genCode} rows={5} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono" />
            <div className="flex gap-2">
              <button onClick={copyCode} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm flex items-center gap-1">{copied ? <Check size={14} /> : <Copy size={14} />} {t('Copy')}</button>
              <button onClick={shareCode} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t('Share')}</button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold">{t('Backup File (.hbt)')}</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={downloadFile} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium flex items-center gap-1"><Download size={14} /> {t('Download Backup')}</button>
          <label className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-1 cursor-pointer">
            <Upload size={14} /> {t('Upload Backup')}
            <input type="file" accept=".hbt,.txt" className="hidden" onChange={uploadFile} />
          </label>
          <button onClick={createSnapshot} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium flex items-center gap-1"><Save size={14} /> {t('Local Snapshot')}</button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold">{t('Import Data')}</h2>
        <div className="flex gap-2">
          <button onClick={() => setMode('merge')} className={`px-3 py-1.5 rounded-xl text-sm ${mode === 'merge' ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>{t('Merge')}</button>
          <button onClick={() => setMode('replace')} className={`px-3 py-1.5 rounded-xl text-sm ${mode === 'replace' ? 'bg-rose-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>{t('Replace')}</button>
        </div>
        <p className="text-xs text-slate-500">{t('Replace mode creates an automatic backup before overwriting your data. Merge mode skips records with the same ID.')}</p>
        <textarea aria-label={t('Import Data')} value={importText} onChange={(e) => setImportText(e.target.value)} rows={4} placeholder={t('Paste transfer code here...')} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
        <div className="flex gap-2">
          <button onClick={previewImport} className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-sm font-medium">{t('Preview')}</button>
          <button onClick={doImport} disabled={!preview} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium disabled:opacity-50">{t('Import')}</button>
        </div>
        {preview && (
          <div className="text-sm text-slate-600 dark:text-slate-300">
            {t('Will import: {habits} habits, {events} events, {notes} notes, {achievements} achievements.', {
              habits: preview.habits.length,
              events: preview.events.length,
              notes: preview.notes.length,
              achievements: preview.achievements.length,
            })}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="font-semibold">{t('Local Snapshots')}</h2>
        {backups.length === 0 && <p className="text-sm text-slate-500">{t('No snapshots yet.')}</p>}
        {backups.map((b) => (
          <div key={b.id} className="flex items-center justify-between gap-2 text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="text-slate-500">{formatDate(b.createdAt)} {b.note ? `· ${b.note}` : ''}</span>
            <div className="flex gap-1">
              <button onClick={async () => { if (confirm(t('Restore this snapshot? Current data will be replaced.'))) { await backupService.restore(b.id); setMsg(t('Snapshot restored.')); } }} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700" title={t('Restore')}><RotateCcw size={14} /></button>
              <button onClick={() => backupService.remove(b.id)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600" title={t('Delete')}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </section>

      {msg && <div className="text-sm text-indigo-600 dark:text-indigo-400">{msg}</div>}

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-500">
        <h2 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">{t('Database')}</h2>
        <div>{t('{habits} habits · {events} events · {notes} notes', { habits: habitCount, events: eventCount, notes: noteCount })}</div>
      </section>
    </div>
  );
}