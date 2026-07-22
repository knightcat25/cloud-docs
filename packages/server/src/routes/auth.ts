import { Hono } from 'hono';
import { getDb, saveDb, schema } from '../db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';

const JWT_SECRET = process.env.JWT_SECRET || 'cloud-docs-secret-change-in-production';

export const authRoute = new Hono();

// Register
authRoute.post('/register', async (c) => {
  const db = getDb();
  const { username, password } = await c.req.json();
  if (!username || !password) return c.json({ ok: false, error: '用户名和密码不能为空' }, 400);
  if (password.length < 4) return c.json({ ok: false, error: '密码至少4位' }, 400);

  const existing = db.select().from(schema.users).where(eq(schema.users.username, username)).get();
  if (existing) return c.json({ ok: false, error: '用户名已被注册' }, 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const result = db.insert(schema.users).values({ username, passwordHash }).returning().get();
  saveDb();
  const token = jwt.sign({ userId: result.id, username: result.username }, JWT_SECRET, { expiresIn: '30d' });

  return c.json({ ok: true, token, user: { id: result.id, username: result.username } });
});

// Login
authRoute.post('/login', async (c) => {
  const db = getDb();
  const { username, password } = await c.req.json();
  if (!username || !password) return c.json({ ok: false, error: '用户名和密码不能为空' }, 400);

  const user = db.select().from(schema.users).where(eq(schema.users.username, username)).get();
  if (!user) return c.json({ ok: false, error: '用户名或密码错误' }, 401);

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return c.json({ ok: false, error: '用户名或密码错误' }, 401);

  const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '30d' });
  return c.json({ ok: true, token, user: { id: user.id, username: user.username } });
});

// Me (check auth)
authRoute.get('/me', authMiddleware, (c) => {
  const user = c.get('user');
  return c.json({ ok: true, user: { id: user.userId, username: user.username } });
});

// Auth middleware
export async function authMiddleware(c: any, next: any) {
  const auth = c.req.header('Authorization');
  if (!auth?.startsWith('Bearer ')) return c.json({ ok: false, error: '未登录' }, 401);

  try {
    const token = auth.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number; username: string };
    c.set('user', payload);
    await next();
  } catch {
    return c.json({ ok: false, error: '登录已过期' }, 401);
  }
}
