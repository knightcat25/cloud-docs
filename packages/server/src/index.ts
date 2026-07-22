import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serve } from '@hono/node-server';
import { readFileSync, existsSync } from 'fs';
import { join, extname } from 'path';
import { authRoute } from './routes/auth';
import { docRoute } from './routes/documents';
import { folderRoute } from './routes/folders';
import { initDb, getDb } from './db';
import { sql } from 'drizzle-orm';

const app = new Hono();

app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

app.route('/api/auth', authRoute);
app.route('/api/documents', docRoute);
app.route('/api/folders', folderRoute);
app.get('/api/health', (c) => c.json({ ok: true }));

// Serve static frontend
const mimeTypes: Record<string,string> = { '.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon' };

// Serve static frontend
const clientDist = join(import.meta.dirname, '../client-dist');
app.get('/favicon.ico', (c) => c.body(null, 204));
app.get('/*', async (c) => {
  const url = new URL(c.req.url);
  let filePath = join(clientDist, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!existsSync(filePath) || !filePath.startsWith(clientDist)) {
    filePath = join(clientDist, 'index.html');
  }
  try {
    const content = readFileSync(filePath);
    const ext = extname(filePath);
    return new Response(content, { headers: { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' } });
  } catch {
    try {
      const html = readFileSync(join(clientDist, 'index.html'), 'utf-8');
      return new Response(html, { headers: { 'Content-Type': 'text/html' } });
    } catch {
      return c.text('Frontend not built', 404);
    }
  }
});

const port = Number(process.env.PORT) || 3000;

async function main() {
  await initDb();
  const db = getDb();

  db.run(sql`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at INTEGER NOT NULL)`);

  db.run(sql`CREATE TABLE IF NOT EXISTS folders (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, owner_id INTEGER NOT NULL REFERENCES users(id), created_at INTEGER NOT NULL)`);

  db.run(sql`CREATE TABLE IF NOT EXISTS documents (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL DEFAULT '无标题文档', content TEXT NOT NULL DEFAULT '', encrypted_content TEXT DEFAULT '', is_encrypted INTEGER NOT NULL DEFAULT 0, tags TEXT NOT NULL DEFAULT '', folder_id INTEGER REFERENCES folders(id), owner_id INTEGER NOT NULL REFERENCES users(id), visibility TEXT NOT NULL DEFAULT 'private', last_opened_at INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`);

  db.run(sql`CREATE TABLE IF NOT EXISTS document_shares (id INTEGER PRIMARY KEY AUTOINCREMENT, document_id INTEGER NOT NULL REFERENCES documents(id), shared_with_user_id INTEGER NOT NULL REFERENCES users(id), created_at INTEGER NOT NULL)`);

  // Add new columns if they don't exist (for existing DBs)
  for (const col of ['encrypted_content', 'tags', 'folder_id', 'last_opened_at', 'is_encrypted']) {
    try { db.run(sql`ALTER TABLE documents ADD COLUMN ${sql.raw(col)} ${col === 'folder_id' || col === 'is_encrypted' || col === 'last_opened_at' ? sql.raw('INTEGER') : sql.raw('TEXT DEFAULT \'\'')}`); } catch { /* column exists */ }
  }

  console.log(`Server running on http://localhost:${port}`);
  serve({ fetch: app.fetch, port });
}

main().catch(console.error);
