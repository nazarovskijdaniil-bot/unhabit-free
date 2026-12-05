import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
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
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="new" element={<CreateHabit />} />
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
  );
}