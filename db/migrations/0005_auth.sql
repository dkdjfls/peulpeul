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
