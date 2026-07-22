import { useState } from 'react';
import { api } from './api';

export default function AuthPage({ onLogin }: { onLogin: (u: any) => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = isRegister
        ? await api.auth.register(username.trim(), password)
        : await api.auth.login(username.trim(), password);
      if (res.ok) {
        localStorage.setItem('token', res.token);
        onLogin(res.user);
      } else {
        setError(res.error);
      }
    } catch (err: any) {
      setError(err.message || '网络错误');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🤖</div>
          <h1 className="text-2xl font-bold text-gray-800">开心机器人出动</h1>
          <p className="text-gray-400 text-sm mt-1">随时随地，记录想法</p>
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <div>
            <input
              type="text" placeholder="用户名" value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400 transition-colors"
              required autoFocus
            />
          </div>
          <div>
            <input
              type="password" placeholder="密码（至少4位）" value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400 transition-colors"
              required minLength={4}
            />
          </div>

          {error && <div className="text-red-500 text-xs text-center bg-red-50 rounded-lg py-2">{error}</div>}

          <button
            type="submit" disabled={loading}
            className="w-full py-3 bg-blue-500 text-white rounded-xl font-medium text-sm hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {loading ? '请稍候...' : isRegister ? '注册' : '登录'}
          </button>

          <div className="text-center text-xs text-gray-400">
            {isRegister ? '已有账号？' : '没有账号？'}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setError(''); }}
              className="text-blue-500 ml-1 hover:underline font-medium">
              {isRegister ? '去登录' : '去注册'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
