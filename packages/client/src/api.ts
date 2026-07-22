const BASE = '/api';
function token() { return localStorage.getItem('token') || ''; }

import { addCachedDoc, getCachedDocs, setCachedDocs, removeCachedDoc, getCachedContent, setCachedContent, addOfflineCreate, getOfflineCreates, removeOfflineCreate } from './offline';

async function request(path: string, opts: RequestInit = {}) {
  const res = await fetch(BASE + path, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}`, ...opts.headers } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

const OFFLINE_KEY = 'offline-saves';
function getEq(): any[] { try { return JSON.parse(localStorage.getItem(OFFLINE_KEY)||'[]'); } catch { return []; } }
function addEq(item: any) { const q = getEq(); const i = q.findIndex((x:any)=>x.docId===item.docId); if (i>=0) q[i]=item; else q.push(item); localStorage.setItem(OFFLINE_KEY,JSON.stringify(q)); }

export async function syncOffline() {
  if (!navigator.onLine) return;
  const creates = getOfflineCreates();
  for (const c of creates) {
    try {
      const res = await request('/documents', { method:'POST', body:JSON.stringify({ title:c.title, content:c.content }) });
      const cc = getCachedContent(c.tempId); if (cc) setCachedContent(res.doc.id, cc);
      removeCachedDoc(c.tempId); addCachedDoc({ ...res.doc, ownerName:'我', sharedKind:'owner', lastOpenedAt:Date.now(), tags:'', isEncrypted:0 } as any);
      removeOfflineCreate(c.tempId);
    } catch { break; }
  }
  const edits = getEq(); const remaining: any[] = [];
  for (const item of edits) {
    if (typeof item.docId==='string' && item.docId.startsWith('offline_')) { remaining.push(item); continue; }
    try { await request(`/documents/${item.docId}`, { method:'PUT', body:JSON.stringify(item.data) }); } catch { remaining.push(item); }
  }
  localStorage.setItem(OFFLINE_KEY, JSON.stringify(remaining));
}

if (typeof window !== 'undefined') window.addEventListener('online', () => syncOffline());

export function saveDoc(docId: number|string, data: any): Promise<any> {
  if (!navigator.onLine || (typeof docId==='string' && docId.startsWith('offline_'))) {
    addEq({ docId, data, time: Date.now() });
    if (data.content) setCachedContent(docId, data.content);
    const ex = getCachedDocs().find(d=>d.id===docId);
    addCachedDoc({ ...ex, id:docId, title:data.title||ex?.title||'无标题文档', updatedAt:Date.now(), lastOpenedAt:Date.now(), tags:data.tags||ex?.tags||'', isEncrypted:data.isEncrypted??ex?.isEncrypted??0, folderId:data.folderId!==undefined?data.folderId:ex?.folderId, _dirty:true } as any);
    return Promise.resolve({ ok:true, offline:true });
  }
  return request(`/documents/${docId}`, { method:'PUT', body:JSON.stringify(data) });
}

export const api = {
  auth: {
    register: (u:string,p:string)=>request('/auth/register',{method:'POST',body:JSON.stringify({username:u,password:p})}),
    login: (u:string,p:string)=>request('/auth/login',{method:'POST',body:JSON.stringify({username:u,password:p})}),
    me: ()=>request('/auth/me'),
  },
  folders: {
    list: ()=>request('/folders'),
    create: (n:string)=>request('/folders',{method:'POST',body:JSON.stringify({name:n})}),
    rename: (id:number,n:string)=>request(`/folders/${id}`,{method:'PUT',body:JSON.stringify({name:n})}),
    delete: (id:number)=>request(`/folders/${id}`,{method:'DELETE'}),
  },
  docs: {
    async list(params?:string) {
      if (!navigator.onLine) return { ok:true, docs:getCachedDocs(), folders:[] };
      try { const res = await request(`/documents${params||''}`); setCachedDocs((res.docs||[]).map((d:any)=>({...d,_offline:false,_dirty:false}))); return res; }
      catch { return { ok:true, docs:getCachedDocs(), folders:[] }; }
    },
    async get(id:number|string) {
      if (typeof id==='string' && id.startsWith('offline_')) { const c=getCachedContent(id); return { ok:true, doc:{id,title:'无标题文档',content:c||'',encryptedContent:'',isEncrypted:0,tags:'',folderId:null,ownerId:0,ownerName:'我',visibility:'private',createdAt:Date.now(),updatedAt:Date.now(),lastOpenedAt:Date.now()} }; }
      if (!navigator.onLine) { const c=getCachedContent(id); const l=getCachedDocs().find(d=>d.id===id); return { ok:true, doc:{id,title:l?.title||'无标题文档',content:c||'',encryptedContent:'',isEncrypted:l?.isEncrypted||0,tags:l?.tags||'',folderId:l?.folderId||null,ownerId:l?.ownerId||0,ownerName:l?.ownerName||'?',visibility:l?.visibility||'private',createdAt:Date.now(),updatedAt:l?.updatedAt||Date.now(),lastOpenedAt:Date.now()} }; }
      const res = await request(`/documents/${id}`); if (res.doc?.content) setCachedContent(id,res.doc.content); return res;
    },
    async create(title?:string,folderId?:number) {
      if (!navigator.onLine) { const tid='offline_'+Date.now(); const c=''; setCachedContent(tid,c); addCachedDoc({id:tid,title:title||'无标题文档',ownerId:0,ownerName:'我',updatedAt:Date.now(),lastOpenedAt:Date.now(),visibility:'private',sharedKind:'owner',tags:'',isEncrypted:0,folderId:folderId||null,_offline:true,_dirty:false} as any); addOfflineCreate({tempId:tid,title:title||'无标题文档',content:c,time:Date.now()}); return {ok:true,doc:{id:tid,title:title||'无标题文档'}}; }
      return request('/documents', { method:'POST', body:JSON.stringify({title,folderId}) });
    },
    update: saveDoc,
    delete: (id:number|string) => {
      if (typeof id==='string' && id.startsWith('offline_')) { removeCachedDoc(id); removeOfflineCreate(id); return Promise.resolve({ok:true}); }
      return request(`/documents/${id}`, { method:'DELETE' });
    },
    share: (id:number,u:string)=>request(`/documents/${id}/share`,{method:'POST',body:JSON.stringify({username:u})}),
    listShares: (id:number)=>request(`/documents/${id}/shares`),
    removeShare: (id:number,s:number)=>request(`/documents/${id}/shares/${s}`,{method:'DELETE'}),
  },
};
