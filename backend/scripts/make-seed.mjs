// frontend/src/data의 문제 데이터와 커뮤니티 예시 글을 DB에 넣는 SQL(db/seed.sql)로 만들어요.
// 사용: npm run db:seed:make  (문제를 고친 뒤 다시 실행하고 db:seed:local / db:seed:remote)
// 문제는 덮어쓰고, 예시 글·댓글은 처음 한 번만 들어가요(사용자 글은 건드리지 않아요).
import fs from 'node:fs';
import { GAME_PLACES } from '../../frontend/src/data/gamePlaces.js';
import { TASKS } from '../../frontend/src/data/tasks.js';
import { SEED_POSTS } from '../../frontend/src/data/community.js';
import { SURPRISES } from '../../frontend/src/data/surprises.js';
import { BADGE_DEFS } from '../../frontend/src/data/badges.js';
import { NOTICES } from '../../frontend/src/data/notices.js';

const q = (s) => (s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);
const ago = (h) => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${Number(h) || 0} hours')`;

const questions = Object.entries(GAME_PLACES).map(([place, game]) =>
  `INSERT INTO questions (place, name, game, tasks, updated_at) VALUES (${q(place)}, ${q(game.name)}, ${q(JSON.stringify(game))}, ${q(JSON.stringify(TASKS[place] || {}))}, datetime('now'))\n` +
  `  ON CONFLICT (place) DO UPDATE SET name = excluded.name, game = excluded.game, tasks = excluded.tasks, updated_at = excluded.updated_at;`);

const posts = SEED_POSTS.flatMap((p) => [
  `INSERT OR IGNORE INTO posts (id, user_id, nickname, place, category, title, body, badge, poll, helpful, solved, created_at) VALUES (${p.id}, 'seed', ${q(p.nickname)}, ${q(p.place)}, ${q(p.category)}, ${q(p.title)}, ${q(p.body)}, ${q(p.badge)}, ${p.poll ? q(JSON.stringify(p.poll)) : 'NULL'}, ${p.helpful || 0}, ${p.solved ? 1 : 0}, ${ago(p.hours)});`,
  ...(p.comments || []).map((c) =>
    `INSERT OR IGNORE INTO comments (id, post_id, user_id, nickname, body, adopted, created_at) VALUES (${c.id}, ${p.id}, 'seed', ${q(c.nickname)}, ${q(c.body)}, ${c.adopted ? 1 : 0}, ${ago(c.hours)});`),
]);

// 돌발 상황 · 배지 (내용은 덮어써요)
const surprises = Object.entries(SURPRISES).flatMap(([place, list]) => list.map((s, k) =>
  `INSERT INTO surprises (id, place, title, who, line, hint, options, sort, updated_at) VALUES (${q(s.id)}, ${q(place)}, ${q(s.title)}, ${q(s.who)}, ${q(s.line)}, ${q(s.hint)}, ${q(JSON.stringify(s.options))}, ${k}, datetime('now'))\n` +
  `  ON CONFLICT (id) DO UPDATE SET place = excluded.place, title = excluded.title, who = excluded.who, line = excluded.line, hint = excluded.hint, options = excluded.options, sort = excluded.sort, updated_at = excluded.updated_at;`));
const badges = BADGE_DEFS.map((b, k) =>
  `INSERT INTO badges (id, icon, name, descr, rule, sort) VALUES (${q(b.id)}, ${q(b.icon)}, ${q(b.name)}, ${q(b.desc)}, ${q(JSON.stringify(b.rule))}, ${k})\n` +
  `  ON CONFLICT (id) DO UPDATE SET icon = excluded.icon, name = excluded.name, descr = excluded.descr, rule = excluded.rule, sort = excluded.sort;`);

const notices = NOTICES.map((n) =>
  `INSERT INTO notices (id, title, body, pinned, created_at) VALUES (${n.id}, ${q(n.title)}, ${q(n.body)}, ${n.pinned ? 1 : 0}, ${q(n.date)})\n` +
  `  ON CONFLICT (id) DO UPDATE SET title = excluded.title, body = excluded.body, pinned = excluded.pinned, created_at = excluded.created_at;`);

fs.writeFileSync('backend/db/seed.sql', `-- 자동 생성 파일 (backend/scripts/make-seed.mjs). 직접 고치지 마세요.\n${questions.join('\n')}\n${posts.join('\n')}\n${surprises.join('\n')}\n${badges.join('\n')}\n${notices.join('\n')}\n`);
console.log(`backend/db/seed.sql: 문제 ${questions.length}곳, 커뮤니티 글 ${SEED_POSTS.length}개, 돌발 상황 ${surprises.length}개, 배지 ${badges.length}개`);
