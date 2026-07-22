import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { Plus, FileText, LogOut, Users, Trash2, Search, FolderPlus, Folder, Tag, Clock, ArrowUpDown } from 'lucide-react';

interface Doc {
  id: number; title: string; ownerId: number; ownerName: string;
  visibility: string; sharedKind: string; tags: string; isEncrypted: number;
  folderId: number | null; folderName?: string;
  updatedAt: number; lastOpenedAt: number;
}
interface Folder { id: number; name: string; }

export default function DocListPage({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [folderFilter, setFolderFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'opened' | 'updated'>('opened');
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const navigate = useNavigate();

  const fetchDocs = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (tagFilter) params.set('tag', tagFilter);
      if (folderFilter) params.set('folder_id', String(folderFilter));
      params.set('sort', sortBy);
      const qs = '?' + params.toString();
      const res = await api.docs.list(qs.length > 1 ? qs : undefined);
      setDocs(res.docs);
    } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }, [search, tagFilter, folderFilter, sortBy]);

  const fetchFolders = useCallback(async () => {
    try { const r = await api.folders.list(); setFolders(r.folders); } catch {}
  }, []);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);
  useEffect(() => { fetchFolders(); }, [fetchFolders]);

  async function createDoc() {
    try {
      const res = await api.docs.create(undefined, folderFilter || undefined);
      navigate(`/doc/${res.doc.id}`);
    } catch (e: any) { setError(e.message); }
  }

  async function deleteDoc(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('删除？')) return;
    try { await api.docs.delete(id); fetchDocs(); } catch (e: any) { setError(e.message); }
  }

  async function createFolder() {
    if (!newFolderName.trim()) return;
    try { await api.folders.create(newFolderName.trim()); setNewFolderName(''); setShowNewFolder(false); fetchFolders(); } catch (e: any) { setError(e.message); }
  }

  async function deleteFolder(id: number) {
    if (!confirm('删除文件夹？（文档不会被删除）')) return;
    try { await api.folders.delete(id); fetchFolders(); fetchDocs(); } catch (e: any) { setError(e.message); }
  }

  function timeAgo(ts: number) {
    const diff = Date.now() - ts;
    const min = Math.floor(diff / 60000);
    if (min < 1) return '刚刚'; if (min < 60) return `${min}分钟前`;
    const hr = Math.floor(min / 60); if (hr < 24) return `${hr}小时前`;
    return `${Math.floor(hr / 24)}天前`;
  }

  const myDocs = docs.filter(d => d.sharedKind === 'owner');
  const sharedDocs = docs.filter(d => d.sharedKind === 'shared');

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar - Folders */}
      <aside className="hidden md:block w-56 bg-white border-r border-gray-100 p-4 flex-shrink-0">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-lg">🤖</span>
          <span className="font-semibold text-gray-800 text-sm">开心机器人出动</span>
        </div>

        <nav className="space-y-1">
          <button onClick={() => setFolderFilter(null)}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${!folderFilter ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
            <FileText size={15} /> 全部文档
          </button>
          {folders.map(f => (
            <div key={f.id} className="group flex items-center">
              <button onClick={() => setFolderFilter(f.id === folderFilter ? null : f.id)}
                className={`flex-1 text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${f.id === folderFilter ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                <Folder size={15} /> {f.name}
              </button>
              <button onClick={() => deleteFolder(f.id)}
                className="p-1 rounded opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </nav>

        {showNewFolder ? (
          <div className="mt-2 flex gap-1">
            <input autoFocus value={newFolderName} onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') createFolder(); if (e.key === 'Escape') setShowNewFolder(false); }}
              placeholder="文件夹名" className="flex-1 px-2 py-1.5 text-xs border border-gray-200 rounded-lg outline-none focus:border-blue-400" />
          </div>
        ) : (
          <button onClick={() => setShowNewFolder(true)}
            className="mt-2 w-full text-left px-3 py-2 rounded-lg text-xs text-gray-400 hover:bg-gray-50 transition-colors flex items-center gap-2">
            <FolderPlus size={14} /> 新建文件夹
          </button>
        )}

        <div className="mt-6 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>{user.username}</span>
            <button onClick={onLogout} className="hover:text-red-400"><LogOut size={13} /></button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 pb-24 md:pb-6">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur border-b border-gray-100">
          <div className="px-4 h-14 flex items-center gap-3">
            {/* Mobile only */}
            <span className="text-lg md:hidden">🤖</span>

            {/* Search */}
            <div className="flex-1 flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2 max-w-md">
              <Search size={15} className="text-gray-400 flex-shrink-0" />
              <input type="text" placeholder="搜索文档..." value={search}
                onChange={e => setSearch(e.target.value)}
                className="flex-1 bg-transparent text-sm outline-none text-gray-700 placeholder-gray-400" />
              {tagFilter && (
                <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Tag size={10} /> {tagFilter}
                  <button onClick={() => setTagFilter('')} className="ml-0.5">×</button>
                </span>
              )}
            </div>

            {/* Sort */}
            <button onClick={() => setSortBy(sortBy === 'opened' ? 'updated' : 'opened')}
              className="p-2 rounded-lg hover:bg-gray-50 text-gray-400 text-xs flex items-center gap-1 flex-shrink-0"
              title={sortBy === 'opened' ? '按打开时间排序' : '按编辑时间排序'}>
              <ArrowUpDown size={14} />
              <span className="hidden sm:inline">{sortBy === 'opened' ? '最新打开' : '最新编辑'}</span>
            </button>

            <button onClick={()=>{const d=document.documentElement;const n=((parseInt(d.getAttribute('data-eye')||'0')||0)+1)%4;d.setAttribute('data-eye',n.toString());localStorage.setItem('eye-mode',n.toString())}} className="p-2 rounded-lg hover:bg-gray-50 text-gray-400 text-xs flex-shrink-0" title="护眼">{['🌞','📜','🌙','🖤'][parseInt(document.documentElement.getAttribute('data-eye')||'0')||0]}</button>            <button onClick={createDoc}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 text-white rounded-xl text-sm font-medium hover:bg-blue-600 transition-colors flex-shrink-0">
              <Plus size={16} /> <span className="hidden sm:inline">新建</span>
            </button>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-4 py-4">
          {error && <div className="mb-3 p-3 bg-red-50 text-red-600 rounded-xl text-xs text-center">{error}</div>}

          {loading ? (
            <div className="text-center py-12 text-gray-400 text-sm">加载中...</div>
          ) : (
            <>
              {/* My Docs */}
              {myDocs.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 px-1">我的文档</h2>
                  <div className="grid gap-1.5">
                    {myDocs.map(doc => (
                      <div key={doc.id}
                        onClick={() => navigate(`/doc/${doc.id}`)}
                        className="group bg-white rounded-xl border border-gray-100 p-3.5 cursor-pointer hover:border-blue-200 hover:shadow-sm transition-all active:scale-[0.99]">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-gray-800 truncate text-sm flex items-center gap-2">
                              {doc.isEncrypted ? '🔒 ' : ''}{doc.title || '无标题文档'}
                            </h3>
                            <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-400 flex-wrap">
                              <span className="flex items-center gap-1"><Clock size={10} /> {timeAgo(doc.lastOpenedAt)}</span>
                              {doc.folderName && <span className="text-gray-300">· {doc.folderName}</span>}
                              {doc.visibility === 'shared' && <span className="text-green-500 flex items-center gap-0.5"><Users size={10} /> 已共享</span>}
                              {doc.tags && doc.tags.split(',').map(t => t.trim()).filter(Boolean).map(t => (
                                <span key={t} onClick={(e) => { e.stopPropagation(); setTagFilter(t); }}
                                  className="bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full hover:bg-blue-100 hover:text-blue-600 cursor-pointer transition-colors">
                                  <Tag size={9} className="inline mr-0.5" />{t}
                                </span>
                              ))}
                            </div>
                          </div>
                          <button onClick={(e) => deleteDoc(doc.id, e)}
                            className="p-1 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Shared */}
              {sharedDocs.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 px-1">共享给我的</h2>
                  <div className="grid gap-1.5">
                    {sharedDocs.map(doc => (
                      <div key={doc.id}
                        onClick={() => navigate(`/doc/${doc.id}`)}
                        className="group bg-white rounded-xl border border-green-100 p-3.5 cursor-pointer hover:border-green-200 hover:shadow-sm transition-all active:scale-[0.99]">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-gray-800 truncate text-sm">{doc.title || '无标题文档'}</h3>
                            <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-400">
                              <span>来自 {doc.ownerName}</span>
                              <span className="flex items-center gap-1"><Clock size={10} /> {timeAgo(doc.lastOpenedAt)}</span>
                            </div>
                          </div>
                          <span className="text-xs text-green-500 bg-green-50 px-2 py-0.5 rounded-full">共享</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {myDocs.length === 0 && sharedDocs.length === 0 && (
                <div className="text-center py-16">
                  <FileText size={40} className="mx-auto text-gray-200 mb-3" />
                  <p className="text-gray-400 text-sm">没有文档</p>
                  <p className="text-gray-300 text-xs mt-1">点击右上角新建按钮开始</p>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Mobile FAB */}
      <button onClick={createDoc}
        className="md:hidden fixed bottom-6 right-6 w-14 h-14 bg-blue-500 text-white rounded-2xl shadow-lg shadow-blue-200 flex items-center justify-center hover:bg-blue-600 active:scale-95 z-40">
        <Plus size={24} />
      </button>

      {/* Mobile folder bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-40 overflow-x-auto">
        <div className="flex px-2 py-1.5 gap-1">
          <button onClick={() => setFolderFilter(null)}
            className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap flex-shrink-0 ${!folderFilter ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-500'}`}>
            全部
          </button>
          {folders.map(f => (
            <button key={f.id} onClick={() => setFolderFilter(f.id === folderFilter ? null : f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap flex-shrink-0 ${f.id === folderFilter ? 'bg-blue-50 text-blue-600 font-medium' : 'text-gray-500'}`}>
              {f.name}
            </button>
          ))}
          <button onClick={() => setShowNewFolder(true)}
            className="px-3 py-1.5 rounded-lg text-xs text-gray-400 whitespace-nowrap flex-shrink-0 hover:bg-gray-50">
            + 文件夹
          </button>
        </div>
        {showNewFolder && (
          <div className="px-2 pb-2 flex gap-1">
            <input autoFocus value={newFolderName} onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') createFolder(); if (e.key === 'Escape') setShowNewFolder(false); }}
              placeholder="名称" className="flex-1 px-2 py-1 text-xs border border-gray-200 rounded-lg outline-none" />
          </div>
        )}
      </div>
    </div>
  );
}
