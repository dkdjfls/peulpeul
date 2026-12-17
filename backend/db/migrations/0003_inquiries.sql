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
