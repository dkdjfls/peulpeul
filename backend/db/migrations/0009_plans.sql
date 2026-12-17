-- 방문 준비 (PRD.md · DESIGN.md 8절): 로그인한 사용자만 저장해요 (user_id = 'u:' + 계정 id)
-- 내 위치 좌표는 어디에도 저장하지 않아요. spot_json에는 고른 장소의 이름·주소·전화·카카오 장소 링크·id만 넣어요.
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
