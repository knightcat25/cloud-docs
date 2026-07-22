import { Hono } from 'hono';
import { getDb, saveDb, schema } from '../db';
import { eq, and, inArray, like, desc, asc } from 'drizzle-orm';
import { authMiddleware } from './auth';

export const docRoute = new Hono();
docRoute.use('*', authMiddleware);

// List docs with filters
docRoute.get('/', (c) => {
  const db = getDb();
  const user = c.get('user');
  const folderId = c.req.query('folder_id');
  const search = c.req.query('search');
  const tag = c.req.query('tag');
  const sort = c.req.query('sort') || 'opened'; // 'opened' | 'updated' | 'created'

  // My docs
  let query = db.select({
    id: schema.documents.id,
    title: schema.documents.title,
    content: schema.documents.content,
    visibility: schema.documents.visibility,
    ownerId: schema.documents.ownerId,
    updatedAt: schema.documents.updatedAt,
    createdAt: schema.documents.createdAt,
    lastOpenedAt: schema.documents.lastOpenedAt,
    folderId: schema.documents.folderId,
    tags: schema.documents.tags,
    isEncrypted: schema.documents.isEncrypted,
  })
    .from(schema.documents)
    .where(eq(schema.documents.ownerId, user.userId));

  if (folderId) query = query.where(eq(schema.documents.folderId, Number(folderId)));
  if (search) query = query.where(like(schema.documents.title, `%${search}%`));
  if (tag) query = query.where(like(schema.documents.tags, `%${tag}%`));

  const sortCol = sort === 'created' ? schema.documents.createdAt : sort === 'updated' ? schema.documents.updatedAt : schema.documents.lastOpenedAt;
  query = query.orderBy(desc(sortCol));

  const myDocs = query.all().map(d => ({ ...d, sharedKind: 'owner' } as any));

  // Shared with me
  let sq = db.select({
    id: schema.documents.id,
    title: schema.documents.title,
    content: schema.documents.content,
    visibility: schema.documents.visibility,
    ownerId: schema.documents.ownerId,
    updatedAt: schema.documents.updatedAt,
    createdAt: schema.documents.createdAt,
    lastOpenedAt: schema.documents.lastOpenedAt,
    folderId: schema.documents.folderId,
    tags: schema.documents.tags,
    isEncrypted: schema.documents.isEncrypted,
  })
    .from(schema.documentShares)
    .innerJoin(schema.documents, eq(schema.documentShares.documentId, schema.documents.id))
    .where(eq(schema.documentShares.sharedWithUserId, user.userId));

  if (search) sq = sq.where(like(schema.documents.title, `%${search}%`));

  const sharedDocs = sq.all().map(d => ({ ...d, sharedKind: 'shared' } as any));

  const allDocs = [...myDocs, ...sharedDocs];
  allDocs.sort((a, b) => b[sort === 'created' ? 'createdAt' : sort === 'updated' ? 'updatedAt' : 'lastOpenedAt'] - a[sort === 'created' ? 'createdAt' : sort === 'updated' ? 'updatedAt' : 'lastOpenedAt']);

  const userIds = [...new Set(allDocs.map(d => d.ownerId))];
  const owners = db.select({ id: schema.users.id, username: schema.users.username })
    .from(schema.users).where(inArray(schema.users.id, userIds)).all();
  const ownerMap = Object.fromEntries(owners.map(o => [o.id, o]));

  // Folders
  const folders = db.select().from(schema.folders).where(eq(schema.folders.ownerId, user.userId)).all();
  const folderMap = Object.fromEntries(folders.map(f => [f.id, f.name]));

  return c.json({
    ok: true,
    docs: allDocs.map(d => ({
      ...d,
      ownerName: ownerMap[d.ownerId]?.username || '?',
      folderName: d.folderId ? folderMap[d.folderId] : null,
      content: undefined, // Don't send content in list
    })),
  });
});

// Get single doc (updates last_opened_at)
docRoute.get('/:id', (c) => {
  const db = getDb();
  const user = c.get('user');
  const docId = Number(c.req.param('id'));

  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, docId)).get();
  if (!doc) return c.json({ ok: false, error: '文档不存在' }, 404);

  if (doc.ownerId !== user.userId) {
    const share = db.select().from(schema.documentShares)
      .where(and(eq(schema.documentShares.documentId, docId), eq(schema.documentShares.sharedWithUserId, user.userId))).get();
    if (!share) return c.json({ ok: false, error: '无权限' }, 403);
  }

  // Update last_opened_at
  db.update(schema.documents).set({ lastOpenedAt: Date.now() }).where(eq(schema.documents.id, docId)).run();
  saveDb();

  const owner = db.select({ id: schema.users.id, username: schema.users.username })
    .from(schema.users).where(eq(schema.users.id, doc.ownerId)).get();

  return c.json({
    ok: true,
    doc: {
      ...doc,
      ownerName: owner?.username || '?',
      // Don't send plain content if encrypted; only send encryptedContent
      content: doc.isEncrypted ? '' : doc.content,
    }
  });
});

// Create
docRoute.post('/', async (c) => {
  const db = getDb();
  const user = c.get('user');
  const { title, content, folderId } = await c.req.json();
  const result = db.insert(schema.documents).values({
    title: title || '无标题文档',
    content: content || '',
    ownerId: user.userId,
    visibility: 'private',
    folderId: folderId || null,
    lastOpenedAt: Date.now(),
  }).returning().get();
  saveDb();
  return c.json({ ok: true, doc: result });
});

// Update
docRoute.put('/:id', async (c) => {
  const db = getDb();
  const user = c.get('user');
  const docId = Number(c.req.param('id'));
  const { title, content, encryptedContent, isEncrypted, tags, folderId, visibility } = await c.req.json();

  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, docId)).get();
  if (!doc) return c.json({ ok: false, error: '文档不存在' }, 404);
  if (doc.ownerId !== user.userId) return c.json({ ok: false, error: '只有文档作者可以编辑' }, 403);

  const updates: any = { updatedAt: Date.now() };
  if (title !== undefined) updates.title = title;
  if (content !== undefined) updates.content = content;
  if (encryptedContent !== undefined) updates.encryptedContent = encryptedContent;
  if (isEncrypted !== undefined) updates.isEncrypted = isEncrypted ? 1 : 0;
  if (tags !== undefined) updates.tags = tags;
  if (folderId !== undefined) updates.folderId = folderId || null;
  if (visibility !== undefined) updates.visibility = visibility;

  db.update(schema.documents).set(updates).where(eq(schema.documents.id, docId)).run();
  saveDb();
  return c.json({ ok: true });
});

// Delete
docRoute.delete('/:id', (c) => {
  const db = getDb();
  const user = c.get('user');
  const docId = Number(c.req.param('id'));

  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, docId)).get();
  if (!doc) return c.json({ ok: false, error: '文档不存在' }, 404);
  if (doc.ownerId !== user.userId) return c.json({ ok: false, error: '只有文档作者可以删除' }, 403);

  db.delete(schema.documentShares).where(eq(schema.documentShares.documentId, docId)).run();
  db.delete(schema.documents).where(eq(schema.documents.id, docId)).run();
  saveDb();
  return c.json({ ok: true });
});

// Share
docRoute.post('/:id/share', async (c) => {
  const db = getDb();
  const user = c.get('user');
  const docId = Number(c.req.param('id'));
  const { username } = await c.req.json();

  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, docId)).get();
  if (!doc) return c.json({ ok: false, error: '文档不存在' }, 404);
  if (doc.ownerId !== user.userId) return c.json({ ok: false, error: '只有文档作者可以分享' }, 403);

  const target = db.select().from(schema.users).where(eq(schema.users.username, username)).get();
  if (!target) return c.json({ ok: false, error: '用户不存在' }, 404);
  if (target.id === user.userId) return c.json({ ok: false, error: '不能分享给自己' }, 400);

  const existing = db.select().from(schema.documentShares)
    .where(and(eq(schema.documentShares.documentId, docId), eq(schema.documentShares.sharedWithUserId, target.id))).get();
  if (existing) return c.json({ ok: false, error: '已分享给该用户' }, 409);

  db.insert(schema.documentShares).values({ documentId: docId, sharedWithUserId: target.id }).run();
  db.update(schema.documents).set({ visibility: 'shared', updatedAt: Date.now() }).where(eq(schema.documents.id, docId)).run();
  saveDb();
  return c.json({ ok: true, message: `已分享给 ${username}` });
});

// List shares
docRoute.get('/:id/shares', (c) => {
  const db = getDb();
  const user = c.get('user');
  const docId = Number(c.req.param('id'));
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, docId)).get();
  if (!doc || doc.ownerId !== user.userId) return c.json({ ok: false, error: '无权限' }, 403);

  const shares = db.select({ id: schema.documentShares.id, username: schema.users.username, createdAt: schema.documentShares.createdAt })
    .from(schema.documentShares).innerJoin(schema.users, eq(schema.documentShares.sharedWithUserId, schema.users.id))
    .where(eq(schema.documentShares.documentId, docId)).all();
  return c.json({ ok: true, shares });
});

// Remove share
docRoute.delete('/:id/shares/:shareId', (c) => {
  const db = getDb();
  const user = c.get('user');
  const docId = Number(c.req.param('id'));
  const shareId = Number(c.req.param('shareId'));
  const doc = db.select().from(schema.documents).where(eq(schema.documents.id, docId)).get();
  if (!doc || doc.ownerId !== user.userId) return c.json({ ok: false, error: '无权限' }, 403);

  db.delete(schema.documentShares).where(eq(schema.documentShares.id, shareId)).run();
  const remaining = db.select().from(schema.documentShares).where(eq(schema.documentShares.documentId, docId)).all();
  if (remaining.length === 0) db.update(schema.documents).set({ visibility: 'private' }).where(eq(schema.documents.id, docId)).run();
  saveDb();
  return c.json({ ok: true });
});
