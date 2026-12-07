import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

const DISMISS_KEY = 'unhabit-install-prompt-dismissed';
const DISMISS_FOR_MS = 30 * 24 * 60 * 60 * 1000;
const SHOW_DELAY_MS = 3500;

interface InstallPromptModalProps {
  enabled: boolean;
}

export function InstallPromptModal({ enabled }: InstallPromptModalProps) {
  const { t } = useI18n();
  const { canInstall, installed, install, isIOS } = useInstallPrompt();
  const [visible, setVisible] = useState(false);
  const brandIcon = `${import.meta.env.BASE_URL}brand-icon.png`;

  useEffect(() => {
    if (!enabled || installed) {
      setVisible(false);
      return;
    }
    let dismissedAt = 0;
    try {
      dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    } catch {
      // Storage can be unavailable; still allow the prompt.
    }
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_FOR_MS) return;
    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, installed]);

  useEffect(() => {
    if (!visible) return;
    const main = document.querySelector<HTMLElement>('main.app-scroll');
    const previousOverflow = main?.style.overflowY ?? '';
    if (main) main.style.overflowY = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors.
      }
      setVisible(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (main) main.style.overflowY = previousOverflow;
    };
  }, [visible]);

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors.
    }
    setVisible(false);
  }

  async function handleInstall() {
    if (!canInstall) return;
    const accepted = await install();
    if (!accepted) {
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors.
      }
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center"
      onClick={dismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-prompt-title"
        className="modal-card relative w-full max-w-sm rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_30px_90px_-30px_rgba(7,12,8,0.6)] dark:border-slate-800/80 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label={t('Close')}
          className="absolute end-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X size={17} />
        </button>

        <div className="flex items-center gap-3 pe-8">
          <img
            src={brandIcon}
            alt=""
            className="h-14 w-14 rounded-2xl object-cover ring-1 ring-brand-400/35 shadow-[0_0_32px_-10px_rgba(163,255,18,0.7)]"
          />
          <div>
            <div className="font-brand text-lg font-semibold tracking-tight">UNHABIT</div>
          </div>
        </div>

        <h2 id="install-prompt-title" className="mt-5 text-lg font-semibold tracking-tight">
          {t('Install App')}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {t('Install the app for offline access and a full-screen experience.')}
        </p>

        {!canInstall && (
          <p className="mt-3 rounded-2xl bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
            {isIOS
              ? t('Open Safari → Share → Add to Home Screen.')
              : t('Use your browser menu → “Add to Home Screen”. The app works offline after the first load.')}
          </p>
        )}

        <div className="mt-5 space-y-2">
          {canInstall ? (
            <>
              <button type="button" onClick={handleInstall} autoFocus className="btn-primary w-full">
                <Download size={16} />
                {t('Install UNHABIT')}
              </button>
              <button type="button" onClick={dismiss} className="btn-secondary w-full">
                {t('Later')}
              </button>
            </>
          ) : (
            <button type="button" onClick={dismiss} autoFocus className="btn-primary w-full">
              {t('Close')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
