// Offline storage utilities
const DOCS_CACHE = 'docs-cache';
const CONTENT_CACHE = 'docs-content';
const OFFLINE_CREATES = 'offline-creates';

export interface CachedDoc {
  id: number | string;
  title: string;
  ownerId: number;
  ownerName: string;
  updatedAt: number;
  lastOpenedAt: number;
  visibility: string;
  sharedKind: string;
  tags: string;
  isEncrypted: number;
  folderId: number | null;
  // Offline flags
  _offline?: boolean; // created offline, not synced
  _dirty?: boolean;   // has unsaved changes
}

// ===== Doc List Cache =====
export function getCachedDocs(): CachedDoc[] {
  try { return JSON.parse(localStorage.getItem(DOCS_CACHE) || '[]'); } catch { return []; }
}

export function setCachedDocs(docs: CachedDoc[]) {
  localStorage.setItem(DOCS_CACHE, JSON.stringify(docs));
}

export function addCachedDoc(doc: CachedDoc) {
  const docs = getCachedDocs().filter(d => d.id !== doc.id);
  docs.unshift(doc);
  setCachedDocs(docs);
}

export function removeCachedDoc(id: number | string) {
  setCachedDocs(getCachedDocs().filter(d => d.id !== id));
}

// ===== Content Cache =====
export function getCachedContent(docId: number | string): string | null {
  try {
    const cache = JSON.parse(localStorage.getItem(CONTENT_CACHE) || '{}');
    return cache[String(docId)] || null;
  } catch { return null; }
}

export function setCachedContent(docId: number | string, content: string) {
  try {
    const cache = JSON.parse(localStorage.getItem(CONTENT_CACHE) || '{}');
    cache[String(docId)] = content;
    localStorage.setItem(CONTENT_CACHE, JSON.stringify(cache));
  } catch { /* quota exceeded */ }
}

// ===== Offline Creates Queue =====
export interface OfflineCreate {
  tempId: string;
  title: string;
  content: string;
  time: number;
}

export function getOfflineCreates(): OfflineCreate[] {
  try { return JSON.parse(localStorage.getItem(OFFLINE_CREATES) || '[]'); } catch { return []; }
}

export function addOfflineCreate(item: OfflineCreate) {
  const q = getOfflineCreates();
  q.push(item);
  localStorage.setItem(OFFLINE_CREATES, JSON.stringify(q));
}

export function removeOfflineCreate(tempId: string) {
  localStorage.setItem(OFFLINE_CREATES, JSON.stringify(getOfflineCreates().filter(c => c.tempId !== tempId)));
}

export function clearOfflineCreates() {
  localStorage.setItem(OFFLINE_CREATES, '[]');
}
