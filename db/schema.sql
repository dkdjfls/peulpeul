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

-- 1:1 문의와 정보 수정 요청 (장소 안내 화면의 "정보 수정 요청")

CREATE TABLE IF NOT EXISTS inquiries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL,
  kind       TEXT NOT NULL,            -- inquiry: 1:1 문의 / correction: 정보 수정 요청
  category   TEXT NOT NULL,            -- 문의 종류, 또는 고칠 부분(절차·준비물·팁·평면도·기타)
  place      TEXT,                     -- 정보 수정 요청일 때 장소
  target     TEXT,                     -- 정보 수정 요청일 때 단계 이름 등
  body       TEXT NOT NULL,
  email      TEXT,                     -- 답변 받을 이메일 (선택)
  status     TEXT NOT NULL DEFAULT 'received',  -- received | answered
  answer     TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_inquiries_user ON inquiries (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_kind ON inquiries (kind, status, created_at DESC);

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

-- 로그인 (카카오 · 구글 연동만, 닉네임만 저장)

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,          -- 데이터에는 'u:' + id 로 저장돼요
  provider      TEXT NOT NULL,             -- kakao | google | dev(로컬 테스트)
  provider_id   TEXT NOT NULL,             -- 카카오 회원번호 / 구글 sub
  nickname      TEXT,                      -- 처음 로그인 직후엔 비어 있어요
  created_at    TEXT NOT NULL,
  last_login_at TEXT NOT NULL,
  UNIQUE (provider, provider_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nickname ON users (lower(nickname)) WHERE nickname IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,             -- 쿠키 값의 SHA-256 (원래 값은 저장 안 해요)
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS oauth_states (
  state      TEXT PRIMARY KEY,
  provider   TEXT NOT NULL,
  return_to  TEXT NOT NULL,
  guest_id   TEXT,
  created_at TEXT NOT NULL
);

-- "이어서 하기": 절차 배우기를 어디까지 봤는지 (사용자마다 가장 최근 하나)
CREATE TABLE IF NOT EXISTS user_resume (
  user_id    TEXT PRIMARY KEY,
  place      TEXT NOT NULL,
  step       INTEGER NOT NULL,   -- 지금 보고 있던 단계 (1부터)
  total      INTEGER NOT NULL,   -- 전체 단계 수
  updated_at TEXT NOT NULL
);

-- 공지사항 (src/data/notices.js → seed)
CREATE TABLE IF NOT EXISTS notices (
  id         INTEGER PRIMARY KEY,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  pinned     INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- 관리자 열은 db/migrations/0008_admin.sql (ALTER) 로 추가돼요 (로컬 Express 는 server/sqlite.js 가 처리)

-- 방문 준비: 방문 계획 · 준비물 체크 (db/migrations/0009_plans.sql 과 같아요)
CREATE TABLE IF NOT EXISTS user_plans (
  user_id    TEXT NOT NULL,
  place      TEXT NOT NULL,              -- funeral · airport · er · court · vote · license
  variant    TEXT NOT NULL DEFAULT 'a',  -- 내 상황 (a / b)
  visit_date TEXT,                       -- 방문 날짜 YYYY-MM-DD
  spot_json  TEXT,                       -- 내가 갈 곳
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, place)
);

-- 준비물 체크 상태 (장소 · 상황마다)
CREATE TABLE IF NOT EXISTS user_checks (
  user_id    TEXT NOT NULL,
  place      TEXT NOT NULL,
  variant    TEXT NOT NULL,
  checked    TEXT NOT NULL,              -- JSON 배열 ["d0","i1"]
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, place, variant)
);
