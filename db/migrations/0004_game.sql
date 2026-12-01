-- 상황극 돌발 상황 · 배지 (내용) + 사용자별 도감 · 완주 기록 · 받은 배지

-- 돌발 상황 내용 (src/data/surprises.js → seed)
CREATE TABLE IF NOT EXISTS surprises (
  id         TEXT PRIMARY KEY,
  place      TEXT NOT NULL,
  title      TEXT NOT NULL,
  who        TEXT,
  line       TEXT NOT NULL,
  hint       TEXT,
  options    TEXT NOT NULL,          -- JSON [{ t, g: best|ok|bad, f }]
  sort       INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_surprises_place ON surprises (place, sort);

-- 배지 내용 (src/data/badges.js → seed). rule: 받는 조건 JSON
CREATE TABLE IF NOT EXISTS badges (
  id    TEXT PRIMARY KEY,
  icon  TEXT NOT NULL,
  name  TEXT NOT NULL,
  descr TEXT NOT NULL,
  rule  TEXT NOT NULL,
  sort  INTEGER NOT NULL DEFAULT 0
);

-- 도감: 사용자가 만난 돌발 상황 (커뮤니티 사연은 story-글번호)
CREATE TABLE IF NOT EXISTS user_surprises (
  user_id     TEXT NOT NULL,
  surprise_id TEXT NOT NULL,
  place       TEXT NOT NULL,
  title       TEXT NOT NULL,
  story       TEXT,                  -- JSON { nickname, postId } (사연일 때)
  n           INTEGER NOT NULL DEFAULT 0,
  best        TEXT NOT NULL,         -- 지금까지 받은 가장 좋은 평가
  best_count  INTEGER NOT NULL DEFAULT 0,
  first_at    TEXT NOT NULL,
  last_at     TEXT NOT NULL,
  PRIMARY KEY (user_id, surprise_id)
);

-- 장소 · 난이도별 최고 점수 비율 (0~1)
CREATE TABLE IF NOT EXISTS user_clears (
  user_id TEXT NOT NULL,
  place   TEXT NOT NULL,
  mode    TEXT NOT NULL,
  ratio   REAL NOT NULL,
  at      TEXT NOT NULL,
  PRIMARY KEY (user_id, place, mode)
);

-- 받은 배지
CREATE TABLE IF NOT EXISTS user_badges (
  user_id   TEXT NOT NULL,
  badge_id  TEXT NOT NULL,
  earned_at TEXT NOT NULL,
  PRIMARY KEY (user_id, badge_id)
);
