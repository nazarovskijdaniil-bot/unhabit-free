import { NavLink, Outlet } from 'react-router-dom';
import { Home, BarChart3, Settings, Archive, Plus, History as HistoryIcon } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';

const desktopItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/history', icon: HistoryIcon, label: 'History' },
  { to: '/stats', icon: BarChart3, label: 'Stats' },
  { to: '/archive', icon: Archive, label: 'Archive' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const mobileItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/history', icon: HistoryIcon, label: 'History' },
  { to: '/stats', icon: BarChart3, label: 'Stats' },
  { to: '/archive', icon: Archive, label: 'Archive' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Layout() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:flex fixed top-0 start-0 h-full w-60 flex-col border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="px-6 py-5">
          <div className="text-xl font-bold tracking-tight leading-tight">Bad Habit<br />Break</div>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {desktopItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`
              }
            >
              <n.icon size={18} /> {t(n.label)}
            </NavLink>
          ))}
        </nav>
        <div className="p-3">
          <NavLink to="/new" className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition">
            <Plus size={18} /> {t('New Habit')}
          </NavLink>
        </div>
      </aside>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 safe-bottom">
        <div className="flex justify-around items-center h-16">
          {mobileItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[10px] sm:text-[11px] ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`
              }
            >
              <n.icon size={20} />
              {t(n.label)}
            </NavLink>
          ))}
        </div>
      </nav>

      <NavLink to="/new" aria-label={t('New Habit')} className="lg:hidden fixed bottom-20 end-4 z-30 w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-lg">
        <Plus size={22} />
      </NavLink>

      <main className="min-h-screen pb-24 lg:pb-6 lg:ms-60">
        <div className="max-w-5xl mx-auto px-4 py-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}