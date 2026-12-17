-- 공지사항 (src/data/notices.js → seed)
CREATE TABLE IF NOT EXISTS notices (
  id         INTEGER PRIMARY KEY,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  pinned     INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
