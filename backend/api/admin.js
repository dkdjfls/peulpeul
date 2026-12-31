// 관리자 API — 관리자 계정(users.is_admin = 1)만 쓸 수 있어요. 서버에서 매번 확인해요.
//   GET  /api/admin/summary                       답변 대기 문의 수
//   GET  /api/admin/inquiries?status=received|answered|all
//   POST /api/admin/inquiries/:id/answer  { answer }
//   GET  /api/admin/notices
//   POST /api/admin/notices               { title, body, pinned }   새 공지
//   POST /api/admin/notices/:id           { title, body, pinned }   공지 수정
//   POST /api/admin/notices/:id/delete
//
// 관리자 지정: npx wrangler d1 execute cheotgeoleum-db --remote --command "UPDATE users SET is_admin = 1 WHERE nickname = '닉네임'"

const text = (v, min, max) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length >= min && s.length <= max ? s : null;
};

export async function handleAdmin(req, db, parts, account, json) {
  if (!account) return json({ error: '로그인이 필요해요.', login: true }, 401);
  if (!account.is_admin) return json({ error: '관리자만 쓸 수 있어요.' }, 403);

  const [, res, idStr, action] = parts; // admin / res / :id / action
  const id = Number(idStr);
  const url = new URL(req.url);
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const now = new Date().toISOString();

  if (res === 'summary' && req.method === 'GET') {
    const q = await db.prepare("SELECT COUNT(*) AS n FROM inquiries WHERE status = 'received'").first();
    return json({ inquiries: q.n });
  }

  // ---------- 문의 · 정보 수정 요청 ----------
  if (res === 'inquiries') {
    if (req.method === 'GET' && !idStr) {
      const st = url.searchParams.get('status');
      const { results } = await db.prepare(
        `SELECT id, kind, category, place, target, body, email, status, answer, created_at AS createdAt
           FROM inquiries WHERE (?1 = 'all' OR status = ?1) ORDER BY created_at DESC, id DESC LIMIT 200`)
        .bind(['received', 'answered'].includes(st) ? st : 'all').all();
      return json(results);
    }
    if (req.method === 'POST' && id && action === 'answer') {
      const answer = text(body.answer, 1, 2000);
      if (!answer) return json({ error: '답변을 적어 주세요.' }, 400);
      await db.prepare("UPDATE inquiries SET answer = ?, status = 'answered' WHERE id = ?").bind(answer, id).run();
      return json({ ok: true, answer, status: 'answered' });
    }
  }

  // ---------- 공지사항 ----------
  if (res === 'notices') {
    if (req.method === 'GET') {
      const { results } = await db.prepare('SELECT id, title, body, pinned, created_at AS date FROM notices ORDER BY pinned DESC, created_at DESC, id DESC').all();
      return json(results.map((n) => ({ ...n, pinned: !!n.pinned })));
    }
    if (req.method === 'POST' && id && action === 'delete') {
      await db.prepare('DELETE FROM notices WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
    if (req.method === 'POST') {
      const title = text(body.title, 2, 80);
      const content = text(body.body, 2, 4000);
      if (!title || !content) return json({ error: '제목과 내용을 적어 주세요.' }, 400);
      if (id) {
        await db.prepare('UPDATE notices SET title = ?, body = ?, pinned = ? WHERE id = ?').bind(title, content, body.pinned ? 1 : 0, id).run();
        return json({ ok: true, id });
      }
      const row = await db.prepare('INSERT INTO notices (title, body, pinned, created_at) VALUES (?, ?, ?, ?) RETURNING id')
        .bind(title, content, body.pinned ? 1 : 0, now.slice(0, 10)).first();
      return json({ ok: true, id: row.id }, 201);
    }
  }

  return json({ error: '없는 API예요.' }, 404);
}
