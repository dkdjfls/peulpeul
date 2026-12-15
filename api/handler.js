// 첫걸음 API — Cloudflare Worker(D1)와 로컬 Express(SQLite)가 같은 코드를 써요.
// db는 D1 방식(prepare().bind().all/first/run, batch)을 따라요.
//
//   GET  /api/questions              장소별 문제 목록 (이름만)
//   GET  /api/questions/:place       { place, name, game, tasks }
//   GET  /api/records                내 기록 (오답 포함)
//   POST /api/records                { place, placeName, score, maxScore, wrong: [...] }
//   GET  /api/wrong                  내 오답 노트
//
//   /api/posts, /api/comments  커뮤니티 (api/community.js)
//
//   /api/auth/...  로그인 (api/auth.js)
//
//   /api/nearby, /api/plans, /api/checks  내 주변 장소 · 방문 계획 · 준비물 체크 (api/plans.js)
//
// 로그인하지 않으면 브라우저마다 만든 익명 ID(X-User-Id 헤더)로, 로그인하면 계정('u:' + id)으로 기록을 나눠요.
import { handleCommunity } from './community.js';
import { handleAuth, identify } from './auth.js';
import { handleGame } from './game.js';
import { handleAdmin } from './admin.js';
import { handleNearby, handlePlans } from './plans.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });


const str = (v, max = 500) => (v == null ? null : String(v).slice(0, max));

export async function handleApi(req, db, env = {}) {
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const [res, id] = parts;

  try {
    if (res === 'auth') return await handleAuth(req, db, env, parts, json);

    // 공지사항
    if (res === 'notices' && req.method === 'GET') {
      const { results } = await db.prepare('SELECT id, title, body, pinned, created_at AS date FROM notices ORDER BY pinned DESC, created_at DESC, id DESC LIMIT 50').all();
      return json(results.map((n) => ({ ...n, pinned: !!n.pinned })));
    }

    // 내 주변 장소 (DB·로그인 필요 없음)
    if (res === 'nearby') return await handleNearby(req, env, url, json);

    const who = await identify(req, db);
    const userOf = () => who.id;

    // 방문 계획 · 준비물 체크 (로그인만)
    if (res === 'plans' || res === 'checks') return await handlePlans(req, db, parts, who, json);

    // 관리자 (api/admin.js)
    if (res === 'admin') return await handleAdmin(req, db, parts, who.account, json);

    // 1:1 문의 · 정보 수정 요청
    if (res === 'inquiries') {
      const user = userOf(req);
      if (!user) return json({ error: 'X-User-Id 헤더가 필요해요.' }, 400);
      if (req.method === 'GET') {
        const { results } = await db.prepare(
          `SELECT id, kind, category, place, target, body, email, status, answer, created_at AS createdAt
             FROM inquiries WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100`).bind(user).all();
        return json(results);
      }
      if (req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const kind = b.kind === 'correction' ? 'correction' : 'inquiry';
        const body = typeof b.body === 'string' ? b.body.trim() : '';
        const email = typeof b.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()) ? b.email.trim().slice(0, 120) : null;
        if (body.length < 5 || body.length > 2000 || !b.category) return json({ error: '내용을 5글자 이상 적어 주세요.' }, 400);
        if (kind === 'correction' && !b.place) return json({ error: '장소 정보가 없어요.' }, 400);
        const at = new Date().toISOString();
        const row = await db.prepare(
          'INSERT INTO inquiries (user_id, kind, category, place, target, body, email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
          .bind(user, kind, str(b.category, 40), str(b.place, 40), str(b.target, 120), body, email, at).first();
        return json({ id: row.id, kind, category: b.category, place: b.place || null, target: b.target || null, body, email, status: 'received', answer: null, createdAt: at }, 201);
      }
    }

    // 돌발 상황 · 배지 · 도감
    if (res === 'surprises' || res === 'badges' || res === 'progress') {
      return await handleGame(req, db, parts, userOf(req), json);
    }

    if (res === 'posts' || res === 'comments') {
      const user = userOf(req);
      if (!user) return json({ error: 'X-User-Id 헤더가 필요해요.' }, 400);
      return await handleCommunity(req, db, parts, user, json, who.account);
    }

    if (res === 'questions' && req.method === 'GET') {
      if (!id) {
        const { results } = await db.prepare('SELECT place, name, updated_at FROM questions ORDER BY rowid').all();
        return json(results);
      }
      const row = await db.prepare('SELECT place, name, game, tasks, updated_at FROM questions WHERE place = ?').bind(id).first();
      if (!row) return json({ error: '없는 장소예요.' }, 404);
      return json({ ...row, game: JSON.parse(row.game), tasks: JSON.parse(row.tasks) });
    }

    if (res === 'records' || res === 'wrong') {
      const user = userOf(req);
      if (!user) return json({ error: 'X-User-Id 헤더가 필요해요.' }, 400);

      if (res === 'wrong' && req.method === 'GET') {
        const { results } = await db.prepare(
          `SELECT w.id, w.record_id AS recordId, w.place, r.place_name AS placeName, w.who, w.mission, w.line, w.choice, w.feedback, w.best, w.at
             FROM wrong_answers w JOIN records r ON r.id = w.record_id
            WHERE w.user_id = ? ORDER BY w.at DESC, w.id LIMIT 300`).bind(user).all();
        return json(results);
      }

      if (res === 'records' && req.method === 'GET') {
        const [recs, wrongs] = await db.batch([
          db.prepare('SELECT id, place, place_name AS placeName, score, max_score AS maxScore, at FROM records WHERE user_id = ? ORDER BY at DESC, id DESC LIMIT 100').bind(user),
          db.prepare('SELECT record_id AS recordId, who, mission, line, choice, feedback, best FROM wrong_answers WHERE user_id = ? ORDER BY id').bind(user),
        ]);
        const byRec = {};
        for (const w of wrongs.results) (byRec[w.recordId] ||= []).push(w);
        return json(recs.results.map((r) => ({ ...r, wrong: byRec[r.id] || [] })));
      }

      if (res === 'records' && req.method === 'POST') {
        const b = await req.json().catch(() => null);
        if (!b || !b.place || !Number.isFinite(+b.score) || !Number.isFinite(+b.maxScore)) return json({ error: '잘못된 기록이에요.' }, 400);
        const at = new Date().toISOString();
        const rec = await db.prepare('INSERT INTO records (user_id, place, place_name, score, max_score, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
          .bind(user, str(b.place, 40), str(b.placeName || b.place, 80), Math.round(+b.score), Math.round(+b.maxScore), at).first();
        const wrong = Array.isArray(b.wrong) ? b.wrong.slice(0, 50) : [];
        if (wrong.length) {
          await db.batch(wrong.map((w) => db.prepare(
            'INSERT INTO wrong_answers (record_id, user_id, place, who, mission, line, choice, feedback, best, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            .bind(rec.id, user, str(b.place, 40), str(w.who, 80), str(w.mission, 120), str(w.line), str(w.choice), str(w.feedback, 1000), str(w.best), at)));
        }
        return json({ id: rec.id, place: b.place, placeName: b.placeName, score: +b.score, maxScore: +b.maxScore, wrong, at }, 201);
      }
    }

    return json({ error: '없는 API예요.' }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: '서버 오류가 났어요.' }, 500);
  }
}
