import { Hono } from 'hono';
import { getDb, saveDb, schema } from '../db';
import { eq, and } from 'drizzle-orm';
import { authMiddleware } from './auth';

export const folderRoute = new Hono();
folderRoute.use('*', authMiddleware);

// List
folderRoute.get('/', (c) => {
  const db = getDb();
  const user = c.get('user');
  const folders = db.select().from(schema.folders)
    .where(eq(schema.folders.ownerId, user.userId))
    .all();
  return c.json({ ok: true, folders });
});

// Create
folderRoute.post('/', async (c) => {
  const db = getDb();
  const user = c.get('user');
  const { name } = await c.req.json();
  if (!name?.trim()) return c.json({ ok: false, error: '名称不能为空' }, 400);
  const result = db.insert(schema.folders).values({ name: name.trim(), ownerId: user.userId }).returning().get();
  saveDb();
  return c.json({ ok: true, folder: result });
});

// Rename
folderRoute.put('/:id', async (c) => {
  const db = getDb();
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  const { name } = await c.req.json();
  const f = db.select().from(schema.folders).where(eq(schema.folders.id, id)).get();
  if (!f || f.ownerId !== user.userId) return c.json({ ok: false, error: '无权限' }, 403);
  db.update(schema.folders).set({ name }).where(eq(schema.folders.id, id)).run();
  saveDb();
  return c.json({ ok: true });
});

// Delete
folderRoute.delete('/:id', (c) => {
  const db = getDb();
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  const f = db.select().from(schema.folders).where(eq(schema.folders.id, id)).get();
  if (!f || f.ownerId !== user.userId) return c.json({ ok: false, error: '无权限' }, 403);
  // Unlink docs from this folder
  db.update(schema.documents).set({ folderId: null }).where(eq(schema.documents.folderId, id)).run();
  db.delete(schema.folders).where(eq(schema.folders.id, id)).run();
  saveDb();
  return c.json({ ok: true });
});
