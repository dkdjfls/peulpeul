-- 새로 만드는 로컬 DB의 테이블 (Cloudflare D1은 migrations/ 를 써요)
-- 방문 · 연습 기록은 브라우저에만 저장해서 여기 없어요. users 에는 관리자만 있어요.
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

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,          -- 데이터에는 'u:' + id 로 저장돼요
  provider      TEXT NOT NULL,             -- kakao | google | dev(로컬 테스트)
  provider_id   TEXT NOT NULL,             -- 카카오 회원번호 / 구글 sub
  nickname      TEXT,                      -- 처음 로그인 직후엔 비어 있어요
  created_at    TEXT NOT NULL,
  last_login_at TEXT NOT NULL,
  UNIQUE (provider, provider_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,             -- 쿠키 값의 SHA-256 (원래 값은 저장 안 해요)
  user_id    TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS oauth_states (
  state      TEXT PRIMARY KEY,
  provider   TEXT NOT NULL,
  return_to  TEXT NOT NULL,
  guest_id   TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notices (
  id         INTEGER PRIMARY KEY,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  pinned     INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inquiries_user ON inquiries (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_kind ON inquiries (kind, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
