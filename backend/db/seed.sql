-- 자동 생성 파일 (backend/scripts/make-seed.mjs). 직접 고치지 마세요.
INSERT INTO notices (id, title, body, pinned, created_at)
SELECT * FROM (
  SELECT 1 AS id, '플플을 찾아 주셔서 고마워요' AS title, '장례식장, 공항, 응급실처럼 처음 가면 긴장되는 곳을 미리 배우고 연습하는 앱이에요.' AS body, 1 AS pinned, '2026-12-01' AS created_at
  UNION ALL SELECT 4 AS id, '가까운 장소를 찾을 수 있어요' AS title, '방문 정보에서 "어디"를 누르면 내 위치에서 가까운 곳을 보여 드려요. 위치를 켜지 않아도 동네 이름으로 찾을 수 있어요.' AS body, 0 AS pinned, '2026-12-16' AS created_at
  UNION ALL SELECT 3 AS id, '방문 준비가 더 쉬워졌어요' AS title, '어디에 언제 가는지 고르면 준비물, 순서, 지도를 차례로 보여 드려요. 당일에는 한 단계씩 같이 가요.' AS body, 0 AS pinned, '2026-12-16' AS created_at
  UNION ALL SELECT 2 AS id, '돌발 상황이 생겼어요' AS title, '연습하다 보면 돌발 상황이 하나 나와요. 만난 상황은 기록의 돌발 카드에 모여요.' AS body, 0 AS pinned, '2026-11-30' AS created_at
) WHERE NOT EXISTS (SELECT 1 FROM notices);
