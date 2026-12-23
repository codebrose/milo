import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

export const db = new DatabaseSync(config.db);
db.exec(`
PRAGMA journal_mode=WAL;
CREATE VIRTUAL TABLE IF NOT EXISTS memory USING fts5(content, category UNINDEXED, source UNINDEXED, updated_at UNINDEXED);
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
  priority TEXT NOT NULL DEFAULT 'normal', due_at TEXT, remind_at TEXT, reminded_at TEXT, overdue_at TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, role TEXT, content TEXT, proactive INTEGER DEFAULT 0, at TEXT);
CREATE TABLE IF NOT EXISTS inbox(id TEXT PRIMARY KEY, text TEXT, reply TEXT, attempts INTEGER DEFAULT 0, done INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS contacts(id INTEGER PRIMARY KEY, name TEXT NOT NULL, number TEXT NOT NULL UNIQUE);
CREATE UNIQUE INDEX IF NOT EXISTS contacts_name ON contacts(lower(name));
`);

export const all = (sql, ...p) => db.prepare(sql).all(...p);
export const get = (sql, ...p) => db.prepare(sql).get(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
export const now = () => new Date().toISOString();
export const log = (role, content, proactive = 0) =>
  run('INSERT INTO messages(role,content,proactive,at) VALUES(?,?,?,?)', role, content, proactive, now());
