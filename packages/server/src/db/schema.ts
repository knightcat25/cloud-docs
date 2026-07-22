import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const folders = sqliteTable('folders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  ownerId: integer('owner_id').notNull().references(() => users.id),
  createdAt: integer('created_at').notNull().$defaultFn(() => Date.now()),
});

export const documents = sqliteTable('documents', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull().default('无标题文档'),
  content: text('content').notNull().default(''),
  encryptedContent: text('encrypted_content').default(''),
  isEncrypted: integer('is_encrypted').notNull().default(0),
  tags: text('tags').notNull().default(''),
  folderId: integer('folder_id').references(() => folders.id),
  ownerId: integer('owner_id').notNull().references(() => users.id),
  visibility: text('visibility').notNull().default('private'),
  lastOpenedAt: integer('last_opened_at').notNull().$defaultFn(() => Date.now()),
  createdAt: integer('created_at').notNull().$defaultFn(() => Date.now()),
  updatedAt: integer('updated_at').notNull().$defaultFn(() => Date.now()),
});

export const documentShares = sqliteTable('document_shares', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  documentId: integer('document_id').notNull().references(() => documents.id),
  sharedWithUserId: integer('shared_with_user_id').notNull().references(() => users.id),
  createdAt: integer('created_at').notNull().$defaultFn(() => Date.now()),
});
