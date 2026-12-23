import { Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from './lib/api';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AutomationsPage } from './pages/AutomationsPage';
import { MessagesPage } from './pages/MessagesPage';
import { PostsPage } from './pages/PostsPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [auth, setAuth] = useState<'loading' | 'yes' | 'no'>('loading');

  useEffect(() => {
    api
      .me()
      .then(() => setAuth('yes'))
      .catch(() => setAuth('no'));
  }, []);

  if (auth === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Carregando…
      </div>
    );
  }

  if (auth === 'no') {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={() => setAuth('yes')} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Layout
      onLogout={async () => {
        await api.logout();
        setAuth('no');
      }}
    >
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/automations" element={<AutomationsPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/posts" element={<PostsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}