import { useEffect } from 'react';
import { useAppStore } from '../store/appStore';

export function useTheme() {
  const theme = useAppStore((s) => s.theme);
  const setResolved = useAppStore((s) => s.setResolvedTheme);
  useEffect(() => {
    const apply = (dark: boolean) => {
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#070c08' : '#f5f7f2');
      setResolved(dark ? 'dark' : 'light');
    };
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const handler = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    apply(theme === 'dark');
  }, [theme, setResolved]);
}