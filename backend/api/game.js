// 돌발 상황 · 배지 · 도감 API (api/handler.js에서 불러요)
//   GET  /api/surprises?place=          돌발 상황 목록
//   GET  /api/badges                    배지 목록 (rule: 받는 조건)
//   GET  /api/progress                  내 도감 · 완주 기록 · 받은 배지
//   POST /api/progress/surprise         { id, place, title, grade, story }   돌발 상황을 만났을 때
//   POST /api/progress/run              { place, mode, ratio }               한 판 끝냈을 때
//   POST /api/progress/badges           { ids: [...] }                       배지 받았을 때
//   GET  /api/progress/resume           이어서 하기 { place, step, total } | null
//   POST /api/progress/resume           { place, step, total } 저장 / { clear: true } 지우기

const RANK = { timeout: 0, bad: 1, ok: 2, best: 3 };
const MODES = ['practice', 'real', 'master'];
const str = (v, max) => (v == null ? null : String(v).slice(0, max));

async function progressOf(db, user) {
  const [seen, clears, badges] = await db.batch([
    db.prepare('SELECT surprise_id, place, title, story, n, best, best_count, first_at FROM user_surprises WHERE user_id = ?').bind(user),
    db.prepare('SELECT place, mode, ratio FROM user_clears WHERE user_id = ?').bind(user),
    db.prepare('SELECT badge_id, earned_at FROM user_badges WHERE user_id = ?').bind(user),
  ]);
  const out = { seen: {}, bestTotal: 0, clears: {}, badges: {} };
  for (const r of seen.results) {
    out.seen[r.surprise_id] = { n: r.n, best: r.best, place: r.place, title: r.title, story: r.story ? JSON.parse(r.story) : null, first: r.first_at };
    out.bestTotal += r.best_count;
  }
  for (const r of clears.results) (out.clears[r.place] ||= {})[r.mode] = r.ratio;
  for (const r of badges.results) out.badges[r.badge_id] = r.earned_at;
  return out;
}

export async function handleGame(req, db, parts, user, json) {
  const [res, action] = parts;
  const url = new URL(req.url);

  if (res === 'surprises' && req.method === 'GET') {
    const place = url.searchParams.get('place');
    const { results } = await db.prepare(
      'SELECT id, place, title, who, line, hint, options FROM surprises WHERE (?1 IS NULL OR place = ?1) ORDER BY place, sort').bind(place || null).all();
    return json(results.map((r) => ({ ...r, options: JSON.parse(r.options) })));
  }

  if (res === 'badges' && req.method === 'GET') {
    const { results } = await db.prepare('SELECT id, icon, name, descr AS "desc", rule FROM badges ORDER BY sort').all();
    return json(results.map((r) => ({ ...r, rule: JSON.parse(r.rule) })));
  }

  if (res !== 'progress') return json({ error: '없는 API예요.' }, 404);
  if (!user) return json({ error: 'X-User-Id 헤더가 필요해요.' }, 400);

  if (req.method === 'GET' && !action) return json(await progressOf(db, user));

  // 이어서 하기
  if (action === 'resume') {
    if (req.method === 'GET') {
      const r = await db.prepare('SELECT place, step, total, updated_at AS at FROM user_resume WHERE user_id = ?').bind(user).first();
      return json(r || null);
    }
    if (req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const step = Math.round(Number(b.step));
      const total = Math.round(Number(b.total));
      if (b.clear || !b.place || !(step > 1) || !(total > 0) || step >= total) {
        // 다 봤거나 지울 때 (다른 장소 기록은 그대로 둬요)
        if (b.clear || !b.place) await db.prepare('DELETE FROM user_resume WHERE user_id = ?').bind(user).run();
        else if (step >= total) await db.prepare('DELETE FROM user_resume WHERE user_id = ? AND place = ?').bind(user, String(b.place)).run();
        return json(null);
      }
      const r = { place: str(b.place, 40), step: Math.min(step, 999), total: Math.min(total, 999), at: new Date().toISOString() };
      await db.prepare(
        `INSERT INTO user_resume (user_id, place, step, total, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT (user_id) DO UPDATE SET place = ?2, step = ?3, total = ?4, updated_at = ?5`).bind(user, r.place, r.step, r.total, r.at).run();
      return json(r);
    }
  }

  const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const now = new Date().toISOString();

  if (req.method === 'POST' && action === 'surprise') {
    if (!b.id || !b.place || !(b.grade in RANK)) return json({ error: '잘못된 기록이에요.' }, 400);
    const id = str(b.id, 60);
    const prev = await db.prepare('SELECT best FROM user_surprises WHERE user_id = ? AND surprise_id = ?').bind(user, id).first();
    const best = !prev || RANK[b.grade] > RANK[prev.best] ? b.grade : prev.best;
    const plusBest = b.grade === 'best' ? 1 : 0;
    await db.prepare(
      `INSERT INTO user_surprises (user_id, surprise_id, place, title, story, n, best, best_count, first_at, last_at)
       VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?7, ?8, ?8)
       ON CONFLICT (user_id, surprise_id) DO UPDATE SET n = n + 1, best = ?6, best_count = best_count + ?7, last_at = ?8`)
      .bind(user, id, str(b.place, 40), str(b.title || id, 120), b.story ? JSON.stringify(b.story).slice(0, 300) : null, best, plusBest, now).run();
    return json({ ok: true, best });
  }

  if (req.method === 'POST' && action === 'run') {
    const ratio = Math.max(0, Math.min(1, Number(b.ratio)));
    if (!b.place || !MODES.includes(b.mode) || !Number.isFinite(ratio)) return json({ error: '잘못된 기록이에요.' }, 400);
    await db.prepare(
      `INSERT INTO user_clears (user_id, place, mode, ratio, at) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT (user_id, place, mode) DO UPDATE SET ratio = MAX(ratio, ?4), at = ?5`)
      .bind(user, str(b.place, 40), b.mode, ratio, now).run();
    return json({ ok: true });
  }

  if (req.method === 'POST' && action === 'badges') {
    const ids = Array.isArray(b.ids) ? b.ids.map((x) => str(x, 40)).filter(Boolean).slice(0, 30) : [];
    if (ids.length) {
      // 배지 목록에 있는 것만 저장
      await db.batch(ids.map((id) => db.prepare(
        'INSERT OR IGNORE INTO user_badges (user_id, badge_id, earned_at) SELECT ?, id, ? FROM badges WHERE id = ?').bind(user, now, id)));
    }
    return json({ ok: true });
  }

  return json({ error: '없는 API예요.' }, 404);
}
