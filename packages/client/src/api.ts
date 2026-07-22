const BASE = '/api';

function token() { return localStorage.getItem('token') || ''; }

async function request(path: string, opts: RequestInit = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}`, ...opts.headers },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

export const api = {
  auth: {
    register: (u:string, p:string) => request('/auth/register', { method:'POST', body:JSON.stringify({username:u,password:p}) }),
    login: (u:string, p:string) => request('/auth/login', { method:'POST', body:JSON.stringify({username:u,password:p}) }),
    me: () => request('/auth/me'),
  },
  folders: {
    list: () => request('/folders'),
    create: (name:string) => request('/folders', { method:'POST', body:JSON.stringify({name}) }),
    rename: (id:number, name:string) => request(`/folders/${id}`, { method:'PUT', body:JSON.stringify({name}) }),
    delete: (id:number) => request(`/folders/${id}`, { method:'DELETE' }),
  },
  docs: {
    list: (params?: string) => request(`/documents${params || ''}`),
    get: (id:number) => request(`/documents/${id}`),
    create: (title?:string, folderId?:number) =>
      request('/documents', { method:'POST', body:JSON.stringify({ title, folderId }) }),
    update: (id:number, data:any) => request(`/documents/${id}`, { method:'PUT', body:JSON.stringify(data) }),
    delete: (id:number) => request(`/documents/${id}`, { method:'DELETE' }),
    share: (id:number, username:string) =>
      request(`/documents/${id}/share`, { method:'POST', body:JSON.stringify({username}) }),
    listShares: (id:number) => request(`/documents/${id}/shares`),
    removeShare: (id:number, shareId:number) =>
      request(`/documents/${id}/shares/${shareId}`, { method:'DELETE' }),
  },
};
