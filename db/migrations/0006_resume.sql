-- "이어서 하기": 절차 배우기를 어디까지 봤는지 (사용자마다 가장 최근 하나)
CREATE TABLE IF NOT EXISTS user_resume (
  user_id    TEXT PRIMARY KEY,
  place      TEXT NOT NULL,
  step       INTEGER NOT NULL,   -- 지금 보고 있던 단계 (1부터)
  total      INTEGER NOT NULL,   -- 전체 단계 수
  updated_at TEXT NOT NULL
);
