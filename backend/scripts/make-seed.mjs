// frontend/src/data/notices.js 의 처음 공지를 DB에 넣는 SQL(db/seed.sql)로 만들어요.
// 사용: npm run db:seed:make
// 공지가 하나도 없을 때만 들어가요. 관리자가 고치거나 지운 공지는 건드리지 않아요.
import fs from 'node:fs';
import { NOTICES } from '../../frontend/src/data/notices.js';

const q = (s) => (s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);
const rows = NOTICES.map((n) => `SELECT ${n.id} AS id, ${q(n.title)} AS title, ${q(n.body)} AS body, ${n.pinned ? 1 : 0} AS pinned, ${q(n.date)} AS created_at`);

fs.writeFileSync('backend/db/seed.sql', `-- 자동 생성 파일 (backend/scripts/make-seed.mjs). 직접 고치지 마세요.
INSERT INTO notices (id, title, body, pinned, created_at)
SELECT * FROM (
  ${rows.join('\n  UNION ALL ')}
) WHERE NOT EXISTS (SELECT 1 FROM notices);
`);
console.log(`backend/db/seed.sql: 공지 ${NOTICES.length}개`);
