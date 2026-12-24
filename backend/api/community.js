// 커뮤니티 API (api/handler.js에서 불러요)
//   GET  /api/posts?place=&category=&q=&mine=1   글 목록
//   POST /api/posts                              글쓰기 { nickname, place, category, title, body, badge, poll: [선택지] }
//   GET  /api/posts/:id                          글 보기 (투표 결과, 댓글 포함)
//   POST /api/posts/:id/helpful                  도움돼요 (누를 때마다 켜기/끄기)
//   POST /api/posts/:id/vote      { option }     "어떻게 해야 했을까?" 투표
//   POST /api/posts/:id/comments  { nickname, body }
//   POST /api/posts/:id/report                   신고 (로그인 필요 · 5번이면 목록에서 숨김)
//   POST /api/comments/:id/adopt                 질문 글쓴이가 댓글 채택

const PLACES = ['funeral', 'airport', 'er', 'court', 'vote', 'license'];
const CATS = ['tip', 'oops', 'question', 'request'];
const HIDE = 5;

const text = (v, min, max) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length >= min && s.length <= max ? s : null;
};

const pollOf = (raw, votes = [], myVote = null) => {
  if (!raw) return null;
  const p = JSON.parse(raw);
  const counts = p.options.map((_, i) => (p.base?.[i] || 0) + (votes.find((v) => v.option === i)?.n || 0));
  return { options: p.options, counts, total: counts.reduce((a, b) => a + b, 0), myVote };
};

const LIST_SQL = `SELECT p.id, p.place, p.category, p.title, p.body, p.nickname, p.badge, p.helpful, p.solved, p.created_at AS createdAt,
  p.user_id = ?5 AS mine, (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments
  FROM posts p
 WHERE p.reports < ${HIDE} AND p.hidden = 0
   AND (?1 IS NULL OR p.place = ?1)
   AND (?2 IS NULL OR p.category = ?2)
   AND (?3 IS NULL OR p.title LIKE ?3 OR p.body LIKE ?3)
   AND (?4 IS NULL OR p.user_id = ?4)
 ORDER BY p.created_at DESC, p.id DESC LIMIT 100`;

export async function handleCommunity(req, db, parts, user, json, account = null) {
  const [res, idStr, action] = parts;
  const id = Number(idStr);
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};

  if (res === 'posts' && !idStr) {
    if (req.method === 'GET') {
      const sp = new URL(req.url).searchParams;
      const place = PLACES.includes(sp.get('place')) ? sp.get('place') : null;
      const cat = CATS.includes(sp.get('category')) ? sp.get('category') : null;
      const qs = (sp.get('q') || '').trim().slice(0, 40);
      const { results } = await db.prepare(LIST_SQL)
        .bind(place, cat, qs ? `%${qs}%` : null, sp.get('mine') ? user : null, user).all();
      return json(results.map((r) => ({ ...r, mine: !!r.mine, solved: !!r.solved })));
    }
    if (req.method === 'POST') {
      if (!account) return json({ error: '글을 쓰려면 로그인이 필요해요.', login: true }, 401);
      if (!account.nickname) return json({ error: '닉네임을 먼저 정해 주세요.', nickname: true }, 403);
      const nickname = account.nickname;
      const title = text(body.title, 2, 80);
      const content = text(body.body, 2, 2000);
      if (!nickname || !title || !content || !PLACES.includes(body.place) || !CATS.includes(body.category)) return json({ error: '장소, 종류, 제목, 내용을 확인해 주세요.' }, 400);
      let poll = null;
      if (Array.isArray(body.poll)) {
        const opts = body.poll.map((o) => text(o, 1, 60)).filter(Boolean).slice(0, 4);
        if (opts.length < 2) return json({ error: '투표 선택지를 2개 이상 적어 주세요.' }, 400);
        poll = JSON.stringify({ options: opts, base: opts.map(() => 0) });
      }
      const row = await db.prepare(
        'INSERT INTO posts (user_id, nickname, place, category, title, body, badge, poll, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
        .bind(user, nickname, body.place, body.category, title, content, text(body.badge, 1, 40), poll, new Date().toISOString()).first();
      return json({ id: row.id }, 201);
    }
  }

  if (res === 'posts' && id) {
    const post = await db.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first();
    if (!post || post.reports >= HIDE || post.hidden) return json({ error: '없는 글이에요.' }, 404);

    if (req.method === 'GET' && !action) {
      const [comments, votes, my] = await db.batch([
        db.prepare('SELECT id, nickname, body, adopted, created_at AS createdAt, user_id = ? AS mine FROM comments WHERE post_id = ? ORDER BY id').bind(user, id),
        db.prepare('SELECT option, COUNT(*) AS n FROM poll_votes WHERE post_id = ? GROUP BY option').bind(id),
        db.prepare(`SELECT (SELECT option FROM poll_votes WHERE post_id = ?1 AND user_id = ?2) AS vote,
                           EXISTS (SELECT 1 FROM post_helpful WHERE post_id = ?1 AND user_id = ?2) AS helpful,
                           EXISTS (SELECT 1 FROM post_reports WHERE post_id = ?1 AND user_id = ?2) AS reported`).bind(id, user),
      ]);
      const m = my.results[0] || {};
      return json({
        id: post.id, place: post.place, category: post.category, title: post.title, body: post.body,
        nickname: post.nickname, badge: post.badge, helpful: post.helpful, solved: !!post.solved, createdAt: post.created_at,
        mine: post.user_id === user, myHelpful: !!m.helpful, reported: !!m.reported,
        poll: pollOf(post.poll, votes.results, m.vote ?? null),
        comments: comments.results.map((c) => ({ ...c, adopted: !!c.adopted, mine: !!c.mine })),
      });
    }

    if (req.method === 'POST' && action === 'helpful') {
      const had = await db.prepare('SELECT 1 AS x FROM post_helpful WHERE post_id = ? AND user_id = ?').bind(id, user).first();
      await db.batch(had
        ? [db.prepare('DELETE FROM post_helpful WHERE post_id = ? AND user_id = ?').bind(id, user), db.prepare('UPDATE posts SET helpful = MAX(helpful - 1, 0) WHERE id = ?').bind(id)]
        : [db.prepare('INSERT INTO post_helpful (post_id, user_id) VALUES (?, ?)').bind(id, user), db.prepare('UPDATE posts SET helpful = helpful + 1 WHERE id = ?').bind(id)]);
      const row = await db.prepare('SELECT helpful FROM posts WHERE id = ?').bind(id).first();
      return json({ helpful: row.helpful, myHelpful: !had });
    }

    if (req.method === 'POST' && action === 'vote') {
      const opt = Number(body.option);
      const n = post.poll ? JSON.parse(post.poll).options.length : 0;
      if (!Number.isInteger(opt) || opt < 0 || opt >= n) return json({ error: '잘못된 선택이에요.' }, 400);
      await db.prepare('INSERT INTO poll_votes (post_id, user_id, option) VALUES (?, ?, ?) ON CONFLICT (post_id, user_id) DO UPDATE SET option = excluded.option').bind(id, user, opt).run();
      const { results } = await db.prepare('SELECT option, COUNT(*) AS n FROM poll_votes WHERE post_id = ? GROUP BY option').bind(id).all();
      return json(pollOf(post.poll, results, opt));
    }

    if (req.method === 'POST' && action === 'comments') {
      if (!account) return json({ error: '댓글을 쓰려면 로그인이 필요해요.', login: true }, 401);
      if (!account.nickname) return json({ error: '닉네임을 먼저 정해 주세요.', nickname: true }, 403);
      const nickname = account.nickname;
      const content = text(body.body, 1, 500);
      if (!nickname || !content) return json({ error: '댓글 내용을 적어 주세요.' }, 400);
      const at = new Date().toISOString();
      const row = await db.prepare('INSERT INTO comments (post_id, user_id, nickname, body, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(id, user, nickname, content, at).first();
      return json({ id: row.id, nickname, body: content, adopted: false, createdAt: at, mine: true }, 201);
    }

    if (req.method === 'POST' && action === 'report') {
      // 익명 ID는 마음대로 바꿀 수 있어서, 한 사람이 여러 번 신고해 글을 숨기지 못하게 계정만 받아요
      if (!account) return json({ error: '신고하려면 로그인이 필요해요.', login: true }, 401);
      if (!account.nickname) return json({ error: '닉네임을 먼저 정해 주세요.', nickname: true }, 403);
      await db.prepare('INSERT OR IGNORE INTO post_reports (post_id, user_id) VALUES (?, ?)').bind(id, user).run();
      await db.prepare('UPDATE posts SET reports = (SELECT COUNT(*) FROM post_reports WHERE post_id = ?1) WHERE id = ?1').bind(id).run();
      return json({ reported: true });
    }
  }

  if (res === 'comments' && id && action === 'adopt' && req.method === 'POST') {
    const c = await db.prepare('SELECT c.id, c.post_id, p.user_id AS owner, p.category FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ?').bind(id).first();
    if (!c) return json({ error: '없는 댓글이에요.' }, 404);
    if (c.owner !== user || c.category !== 'question') return json({ error: '질문을 쓴 사람만 채택할 수 있어요.' }, 403);
    await db.batch([
      db.prepare('UPDATE comments SET adopted = (id = ?) WHERE post_id = ?').bind(id, c.post_id),
      db.prepare('UPDATE posts SET solved = 1 WHERE id = ?').bind(c.post_id),
    ]);
    return json({ adopted: id, solved: true });
  }

  return json({ error: '없는 API예요.' }, 404);
}
