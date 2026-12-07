import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
import { InstallPromptProvider } from '../hooks/useInstallPrompt';
import { ensureSettings } from '../database/db';
import { useAppStore } from '../store/appStore';
import { Layout } from '../components/Layout';
import { Home } from '../pages/Home';
import { CreateHabit } from '../pages/CreateHabit';
import { EditHabit } from '../pages/EditHabit';
import { HabitDetail } from '../pages/HabitDetail';
import { AddNote } from '../pages/AddNote';
import { Archive } from '../pages/Archive';
import { History } from '../pages/History';
import { Stats } from '../pages/Stats';
import { Settings } from '../pages/Settings';
import { Sos } from '../pages/Sos';

export default function App() {
  useTheme();
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
  useEffect(() => {
    ensureSettings().then((s) => {
      // Zustand already hydrates the theme from localStorage when present.
      if (!localStorage.getItem('bhb-settings')) {
        useAppStore.getState().setTheme(s.theme);
      }
    });
  }, []);

  useEffect(() => {
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const isStandalone = () =>
      standaloneQuery.matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isEditable = (target: EventTarget | null) =>
      target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]');

    const blockGesture = (event: Event) => {
      if (isStandalone()) event.preventDefault();
    };
    const blockPinch = (event: TouchEvent) => {
      if (isStandalone() && event.touches.length > 1) event.preventDefault();
    };
    const blockContextMenu = (event: MouseEvent) => {
      if (!isStandalone() || isEditable(event.target)) return;
      event.preventDefault();
    };
    const blockCopy = (event: ClipboardEvent) => {
      if (isEditable(event.target)) return;
      event.preventDefault();
    };
    const blockDrag = (event: DragEvent) => {
      if (isStandalone()) event.preventDefault();
    };

    document.addEventListener('gesturestart', blockGesture);
    document.addEventListener('gesturechange', blockGesture);
    document.addEventListener('touchmove', blockPinch, { passive: false });
    document.addEventListener('contextmenu', blockContextMenu);
    document.addEventListener('copy', blockCopy);
    document.addEventListener('dragstart', blockDrag);
    return () => {
      document.removeEventListener('gesturestart', blockGesture);
      document.removeEventListener('gesturechange', blockGesture);
      document.removeEventListener('touchmove', blockPinch);
      document.removeEventListener('contextmenu', blockContextMenu);
      document.removeEventListener('copy', blockCopy);
      document.removeEventListener('dragstart', blockDrag);
    };
  }, []);
  return (
    <InstallPromptProvider>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="new" element={<CreateHabit />} />
            <Route path="sos" element={<Sos />} />
            <Route path="habit/:id" element={<HabitDetail />} />
            <Route path="habit/:id/edit" element={<EditHabit />} />
            <Route path="habit/:id/note" element={<AddNote />} />
            <Route path="archive" element={<Archive />} />
            <Route path="history" element={<History />} />
            <Route path="stats" element={<Stats />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </InstallPromptProvider>
  );
}