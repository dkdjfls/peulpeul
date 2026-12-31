// 플플 API — Cloudflare Pages Functions(D1)와 로컬 Express(SQLite)가 같은 코드를 써요.
// db는 D1 방식(prepare().bind().all/first/run, batch)을 따라요.
//
//   GET      /api/notices       소식 (관리자가 쓴 공지)
//   GET      /api/nearby        내 주변 장소 (api/nearby.js)
//   GET·POST /api/inquiries     1:1 문의 · "안내가 달라요"
//   /api/auth/...               관리자 로그인 (api/auth.js)
//   /api/admin/...              문의 답변 · 공지 관리 (api/admin.js)
//
// 방문 · 체크 · 연습 기록은 서버로 보내지 않고 사용자 브라우저에만 저장해요 (DESIGN.md 6절).
// 문의는 브라우저마다 만든 익명 ID(X-User-Id 헤더)로 나눠서, 보낸 휴대폰에서만 답변이 보여요.
import { handleAuth, identify } from './auth.js';
import { handleAdmin } from './admin.js';
import { handleNearby } from './nearby.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });


const str = (v, max = 500) => (v == null ? null : String(v).slice(0, max));

export async function handleApi(req, db, env = {}) {
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const [res] = parts;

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

    // 관리자 (api/admin.js)
    if (res === 'admin') return await handleAdmin(req, db, parts, who.account, json);

    // 1:1 문의 · 정보 수정 요청
    if (res === 'inquiries') {
      const user = who.id;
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

    return json({ error: '없는 API예요.' }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: '서버 오류가 났어요.' }, 500);
  }
}
