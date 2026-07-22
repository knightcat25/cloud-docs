import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import AuthPage from './AuthPage';
import DocListPage from './DocListPage';
import EditorPage from './EditorPage';
import { api } from './api';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (t) {
      api.auth.me()
        .then(r => r.ok ? setUser(r.user) : localStorage.removeItem('token'))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) return <div className="flex items-center justify-center h-screen text-gray-400">加载中...</div>;

  if (!user) return <AuthPage onLogin={setUser} />;

  return (
    <Routes>
      <Route path="/" element={<DocListPage user={user} onLogout={() => { setUser(null); localStorage.removeItem('token'); }} />} />
      <Route path="/doc/:id" element={<EditorPage user={user} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
