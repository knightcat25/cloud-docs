import initSqlJs, { type Database as SqlJsDb } from 'sql.js';
import { drizzle, type SqlJsDatabase } from 'drizzle-orm/sql-js';
import fs from 'fs';
import * as schema from './schema';

let _db: SqlJsDatabase<typeof schema>;
let _sqlite: SqlJsDb;

export async function initDb(): Promise<SqlJsDatabase<typeof schema>> {
  if (_db) return _db;
  const SQL = await initSqlJs();
  const filename = 'data.db';
  if (fs.existsSync(filename)) {
    const buffer = fs.readFileSync(filename);
    _sqlite = new SQL.Database(buffer);
  } else {
    _sqlite = new SQL.Database();
  }
  _sqlite.run('PRAGMA foreign_keys = ON');
  _db = drizzle(_sqlite, { schema });
  return _db;
}

export function getDb(): SqlJsDatabase<typeof schema> {
  if (!_db) throw new Error('DB not initialized. Call initDb() first.');
  return _db;
}

export function saveDb(): void {
  if (!_sqlite) return;
  const data = _sqlite.export();
  fs.writeFileSync('data.db', Buffer.from(data));
}

export { schema };
