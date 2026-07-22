import { useState, useEffect } from 'react';
import { api } from './api';
import { X, Trash2, UserPlus } from 'lucide-react';

export default function ShareModal({ docId, user, onClose }: { docId: number; user: any; onClose: () => void }) {
  const [shares, setShares] = useState<any[]>([]);
  const [username, setUsername] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api.docs.listShares(docId).then(r => setShares(r.shares)).catch(() => {});
  }, [docId]);

  async function addShare() {
    setErr(''); setMsg('');
    if (!username.trim()) return;
    try {
      const r = await api.docs.share(docId, username.trim());
      setMsg(r.message);
      setUsername('');
      const res = await api.docs.listShares(docId);
      setShares(res.shares);
    } catch (e: any) { setErr(e.message); }
  }

  async function removeShare(shareId: number) {
    try {
      await api.docs.removeShare(docId, shareId);
      setShares(shares.filter(s => s.id !== shareId));
    } catch (e: any) { setErr(e.message); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-t-2xl p-5 animate-slide-up max-h-[70vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800">分享文档</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100"><X size={18} /></button>
        </div>

        {/* Add share */}
        <div className="flex gap-2 mb-4">
          <input
            type="text" placeholder="输入用户名" value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addShare()}
            className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-400"
          />
          <button onClick={addShare}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 text-white rounded-xl text-sm font-medium hover:bg-blue-600">
            <UserPlus size={14} /> 分享
          </button>
        </div>

        {msg && <div className="text-xs text-green-500 mb-3 bg-green-50 rounded-lg px-3 py-2">{msg}</div>}
        {err && <div className="text-xs text-red-500 mb-3 bg-red-50 rounded-lg px-3 py-2">{err}</div>}

        {/* Share list */}
        {shares.length > 0 && (
          <div>
            <p className="text-xs text-gray-400 mb-2 font-medium">已共享给</p>
            <div className="space-y-1">
              {shares.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-gray-50">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-medium">
                      {s.username[0]?.toUpperCase()}
                    </div>
                    <span className="text-sm text-gray-700">{s.username}</span>
                  </div>
                  <button onClick={() => removeShare(s.id)}
                    className="p-1 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
