-- 첫걸음 DB 구조 (Cloudflare D1 = SQLite, 로컬 Express도 같은 구조를 써요)

-- 상황극 테스트 문제: 장소별 게임 데이터(사람·대사·선택지)와 직접 해보기 체험 설정
CREATE TABLE IF NOT EXISTS questions (
  place      TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  game       TEXT NOT NULL,          -- JSON (src/data/gamePlaces.js)
  tasks      TEXT NOT NULL,          -- JSON (src/data/tasks.js)
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 상황극을 끝낼 때마다 쌓이는 기록
CREATE TABLE IF NOT EXISTS records (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL,
  place      TEXT NOT NULL,
  place_name TEXT NOT NULL,
  score      INTEGER NOT NULL,
  max_score  INTEGER NOT NULL,
  at         TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_records_user ON records (user_id, at DESC);

-- 오답 노트: 기록 하나에 여러 개
CREATE TABLE IF NOT EXISTS wrong_answers (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  record_id INTEGER NOT NULL REFERENCES records (id) ON DELETE CASCADE,
  user_id   TEXT NOT NULL,
  place     TEXT NOT NULL,
  who       TEXT,
  mission   TEXT,
  line      TEXT,
  choice    TEXT,
  feedback  TEXT,
  best      TEXT,
  at        TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_wrong_user ON wrong_answers (user_id, at DESC);
