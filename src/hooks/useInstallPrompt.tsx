import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallPromptValue {
  canInstall: boolean;
  installed: boolean;
  install: () => Promise<boolean>;
  isIOS: boolean;
}

const InstallPromptContext = createContext<InstallPromptValue | null>(null);

let capturedPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(event: BeforeInstallPromptEvent) => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    capturedPrompt = event as BeforeInstallPromptEvent;
    promptListeners.forEach((listener) => listener(capturedPrompt as BeforeInstallPromptEvent));
  });
}

function isStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectIOS() {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function InstallPromptProvider({ children }: { children: ReactNode }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(capturedPrompt);
  const [installed, setInstalled] = useState(isStandalone);
  const [isIOS] = useState(detectIOS);

  useEffect(() => {
    const onPrompt = (event: BeforeInstallPromptEvent) => setDeferred(event);
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
      capturedPrompt = null;
    };
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const onStandaloneChange = () => {
      if (standaloneQuery.matches) setInstalled(true);
    };

    promptListeners.add(onPrompt);
    if (capturedPrompt) setDeferred(capturedPrompt);
    window.addEventListener('appinstalled', onInstalled);
    standaloneQuery.addEventListener('change', onStandaloneChange);
    return () => {
      promptListeners.delete(onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      standaloneQuery.removeEventListener('change', onStandaloneChange);
    };
  }, []);

  async function install() {
    if (!deferred) return false;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setDeferred(null);
    capturedPrompt = null;
    return choice.outcome === 'accepted';
  }

  return (
    <InstallPromptContext.Provider value={{ canInstall: !!deferred, installed, install, isIOS }}>
      {children}
    </InstallPromptContext.Provider>
  );
}

export function useInstallPrompt() {
  const context = useContext(InstallPromptContext);
  if (!context) throw new Error('useInstallPrompt must be used inside InstallPromptProvider');
  return context;
}
