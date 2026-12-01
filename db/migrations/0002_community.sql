-- 커뮤니티: 글, 댓글, 도움돼요, 투표, 신고

CREATE TABLE IF NOT EXISTS posts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL,
  nickname   TEXT NOT NULL,
  place      TEXT NOT NULL,
  category   TEXT NOT NULL,          -- tip | oops | question | request
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  badge      TEXT,                   -- 예) 장례식장 테스트 완료
  poll       TEXT,                   -- JSON { options: [...], base: [...] }
  helpful    INTEGER NOT NULL DEFAULT 0,
  solved     INTEGER NOT NULL DEFAULT 0,
  reports    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_place ON posts (place, created_at DESC);

CREATE TABLE IF NOT EXISTS comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id    INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL,
  nickname   TEXT NOT NULL,
  body       TEXT NOT NULL,
  adopted    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments (post_id, id);

CREATE TABLE IF NOT EXISTS post_helpful (
  post_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS poll_votes (
  post_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  option  INTEGER NOT NULL,
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS post_reports (
  post_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  PRIMARY KEY (post_id, user_id)
);
