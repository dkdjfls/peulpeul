// 로컬 Express용: Node 내장 SQLite(node:sqlite)를 Cloudflare D1과 같은 모양으로 감싸요.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDb(file, root) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec(fs.readFileSync(path.join(root, 'db', 'schema.sql'), 'utf8'));
  // 나중에 추가된 열 (이미 있으면 건너뛰어요) — backend/db/migrations/0008_admin.sql
  for (const sql of [
    'ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE posts ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0',
  ]) {
    try { raw.exec(sql); } catch { /* duplicate column */ }
  }
  const seed = path.join(root, 'db', 'seed.sql');
  if (fs.existsSync(seed)) raw.exec(fs.readFileSync(seed, 'utf8'));

  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: raw.prepare(sql).all(...args) }),
    first: async () => raw.prepare(sql).get(...args) ?? null,
    run: async () => raw.prepare(sql).run(...args),
    syncAll: () => ({ results: raw.prepare(sql).all(...args) }),
  });

  return {
    prepare: (sql) => stmt(sql),
    batch: async (list) => {
      raw.exec('BEGIN');
      try {
        const out = list.map((s) => s.syncAll());
        raw.exec('COMMIT');
        return out;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
