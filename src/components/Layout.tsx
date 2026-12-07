import { useLayoutEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Home, BarChart3, Settings, Archive, Plus, History as HistoryIcon, HeartPulse } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import { InstallPromptModal } from './InstallPromptModal';

const desktopItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/sos', icon: HeartPulse, label: 'SOS' },
  { to: '/history', icon: HistoryIcon, label: 'History' },
  { to: '/stats', icon: BarChart3, label: 'Stats' },
  { to: '/archive', icon: Archive, label: 'Archive' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const mobileItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/sos', icon: HeartPulse, label: 'SOS' },
  { to: '/history', icon: HistoryIcon, label: 'History' },
  { to: '/stats', icon: BarChart3, label: 'Stats' },
  { to: '/archive', icon: Archive, label: 'Archive' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Layout() {
  const { t } = useI18n();
  const location = useLocation();
  const isHomePage = location.pathname === '/';
  const scrollRef = useRef<HTMLElement>(null);
  const brandIcon = `${import.meta.env.BASE_URL}brand-icon.png`;

  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="app-ambient safe-top h-dvh overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:flex fixed top-0 start-0 h-full w-60 flex-col border-e border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/80 backdrop-blur-xl z-30">
        <div className="flex items-center gap-3 px-5 py-5">
          <img src={brandIcon} alt="" className="h-10 w-10 rounded-2xl object-cover ring-1 ring-brand-400/35 shadow-[0_0_28px_-8px_rgba(163,255,18,0.65)]" />
          <div className="leading-tight">
            <div className="font-brand text-[14px] font-semibold tracking-tight">UN<span className="text-brand-700 dark:text-brand-300">HABIT</span></div>
          </div>
        </div>
        <div className="mx-5 h-px bg-slate-200/70 dark:bg-slate-800/70" />
        <nav className="flex-1 px-3 py-4 space-y-1">
          {desktopItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-100/70 dark:bg-brand-400/10 text-brand-800 dark:text-brand-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <n.icon size={18} className={isActive ? 'text-brand-700 dark:text-brand-300' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'} />
                  <span>{t(n.label)}</span>
                  {isActive && <span className="ms-auto h-1.5 w-1.5 rounded-full bg-brand-400 shadow-[0_0_10px_rgba(163,255,18,0.9)]" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        {isHomePage && (
          <div className="p-3">
            <NavLink to="/new" className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-brand-400 text-slate-950 font-semibold hover:bg-brand-300 transition shadow-[0_0_30px_-12px_rgba(163,255,18,0.8)]">
              <Plus size={18} strokeWidth={2.5} /> {t('New Habit')}
            </NavLink>
          </div>
        )}
      </aside>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/92 dark:bg-slate-950/92 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800/80 safe-bottom">
        <div className="flex justify-around items-center h-16 px-1">
          {mobileItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 text-[10px] sm:text-[11px] font-medium transition-colors ${isActive ? 'text-brand-700 dark:text-brand-300' : 'text-slate-500'}`
              }
            >
              {({ isActive }) => (
                <>
                  <n.icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
                  <span>{t(n.label)}</span>
                  <span className={`h-1 w-1 rounded-full ${isActive ? 'bg-brand-400' : 'bg-transparent'}`} />
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {isHomePage && (
        <NavLink to="/new" aria-label={t('New Habit')} className="lg:hidden fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] end-4 z-30 w-12 h-12 rounded-full bg-brand-400 text-slate-950 flex items-center justify-center shadow-[0_0_32px_-8px_rgba(163,255,18,0.8)] transition-transform active:scale-90">
          <Plus size={22} strokeWidth={2.6} />
        </NavLink>
      )}

      <main
        ref={scrollRef}
        className="app-scroll h-full overflow-y-auto overflow-x-hidden pb-[calc(6rem+env(safe-area-inset-bottom))] lg:ms-60 lg:pb-6"
      >
        <div key={location.pathname} className="page-enter max-w-5xl mx-auto px-4 pt-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <InstallPromptModal enabled={location.pathname === '/'} />
    </div>
  );
}