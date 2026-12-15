// 방문 준비 API (PRD.md F1·F2·F3·F5, DESIGN.md 8절)
//
//   GET    /api/nearby?place=funeral&x=127.03&y=37.50   내 주변 장소 (게스트 가능)
//   GET    /api/nearby?place=funeral&q=강남구          동네 이름으로 찾기
//   GET    /api/plans                                   내 방문 계획 + 체크 상태 (로그인)
//   PUT    /api/plans/:place                            { variant?, visitDate?, spot? } (로그인)
//   DELETE /api/plans/:place                            방문 계획 지우기 (로그인)
//   PUT    /api/checks/:place/:variant                  { checked: ["d0","i1"] } (로그인)
//
// 개인정보: 내 위치 좌표는 소수점 둘째 자리(약 1km)로 한 번 더 뭉갠 뒤 카카오 검색에만 쓰고,
// 저장하지도 로그에 남기지도 않아요. 정확한 거리는 화면(휴대폰)이 계산해요.

export const PLACES = ['funeral', 'airport', 'er', 'court', 'vote', 'license'];
const VARIANTS = ['a', 'b'];

// 카카오 키워드 검색 + 거르기 (DESIGN.md 3절, 2026-12-15 실제 결과로 확인)
// 공항은 앱 안 목록(src/data/airports.js)이라 여기 없어요.
const SEARCH = {
  funeral: { query: '장례식장', ok: (d) => d.category_name.endsWith('> 장례식장') },
  er: { query: '응급실', ok: (d) => d.category_name.endsWith('> 응급실') },
  court: { query: '법원', code: 'PO3', ok: (d) => d.category_name.includes('사법기관 > 법원') && !/민원|별관/.test(d.place_name) },
  // 투표소는 지도에 없어서(검색 0건) 사전투표소가 보통 설치되는 동 주민센터(행정복지센터)를 보여줘요
  vote: { query: '행정복지센터', code: 'PO3', ok: (d) => d.category_name.includes('> 행정복지센터') && !/예정|출장소/.test(d.place_name) },
  license: { query: '운전면허시험장', ok: (d) => d.category_name.endsWith('운전면허시험장') && d.place_name.endsWith('운전면허시험장') },
};

const KAKAO_URL = 'https://dapi.kakao.com/v2/local/search/keyword.json';
const TIMEOUT_MS = 4000;

const fail = (json, status, code, error) => json({ error, code }, status);

// 약 1km 단위로 뭉개기
const blur = (v) => Math.round(v * 100) / 100;

async function kakao(key, params) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(`${KAKAO_URL}?${new URLSearchParams(params)}`, { headers: { Authorization: `KakaoAK ${key}` }, signal: ctl.signal });
    const body = await r.json().catch(() => ({}));
    return { status: r.status, body };
  } finally {
    clearTimeout(timer);
  }
}

export async function handleNearby(req, env, url, json) {
  if (req.method !== 'GET') return fail(json, 405, 'method', '지원하지 않는 요청이에요.');
  const place = url.searchParams.get('place');
  const cfg = SEARCH[place];
  if (!cfg) return fail(json, 400, 'validation_error', '주변 찾기를 할 수 없는 장소예요.');

  const q = (url.searchParams.get('q') || '').trim();
  const xs = url.searchParams.get('x');
  const ys = url.searchParams.get('y');
  const params = { size: '15' };
  if (cfg.code) params.category_group_code = cfg.code;

  if (q) {
    if (q.length > 30) return fail(json, 400, 'validation_error', '동네 이름은 30자 안으로 써 주세요.');
    params.query = `${q} ${cfg.query}`;
  } else {
    const x = Number(xs);
    const y = Number(ys);
    // 대한민국 범위 안의 경도·위도만 받아요
    if (!xs || !ys || !Number.isFinite(x) || !Number.isFinite(y) || x < 124 || x > 132 || y < 33 || y > 39.5) {
      return fail(json, 400, 'validation_error', '위치 정보가 올바르지 않아요.');
    }
    Object.assign(params, { query: cfg.query, x: blur(x).toFixed(2), y: blur(y).toFixed(2), radius: '20000', sort: 'distance' });
  }

  const key = env.KAKAO_LOCAL_KEY || env.KAKAO_CLIENT_ID;
  if (!key) return fail(json, 503, 'not_configured', '주변 찾기를 준비하고 있어요. 공식 사이트 버튼을 이용해 주세요.');

  const seen = new Set();
  const places = [];
  try {
    // 걸러내고 나면 적을 수 있어서 2쪽까지 봐요
    for (let page = 1; page <= 2 && places.length < 15; page++) {
      const { status, body } = await kakao(key, { ...params, page: String(page) });
      if (status === 400 && body.code === -10) return fail(json, 429, 'quota', '지금은 주변 장소를 불러오지 못해요. 잠시 후 다시 시도해 주세요.');
      if (status === 401 || status === 403) return fail(json, 503, 'not_configured', '주변 찾기를 준비하고 있어요. 공식 사이트 버튼을 이용해 주세요.');
      if (status !== 200 || !Array.isArray(body.documents)) return fail(json, 502, 'upstream', '지금은 주변 장소를 불러오지 못해요. 잠시 후 다시 시도해 주세요.');
      for (const d of body.documents) {
        if (!cfg.ok(d) || seen.has(d.place_name)) continue;
        seen.add(d.place_name);
        places.push({
          id: String(d.id),
          name: d.place_name,
          address: d.road_address_name || d.address_name || '',
          phone: d.phone || '',
          x: Number(d.x),
          y: Number(d.y),
          url: String(d.place_url || '').replace(/^http:/, 'https:'),
        });
        if (places.length >= 15) break;
      }
      if (body.meta?.is_end) break;
    }
  } catch (e) {
    // 요청 주소(좌표 포함)가 로그에 남지 않게 오류 종류만 남겨요
    if (e?.name === 'AbortError') return fail(json, 504, 'timeout', '응답이 늦어요. 잠시 후 다시 시도해 주세요.');
    console.error('nearby: kakao request failed', e?.name || 'Error');
    return fail(json, 502, 'upstream', '지금은 주변 장소를 불러오지 못해요. 잠시 후 다시 시도해 주세요.');
  }
  return json({ places });
}

// ---------- 방문 계획 · 체크 (로그인만) ----------

// 한국 시간 오늘 (YYYY-MM-DD)
const todayKst = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function cleanSpot(s) {
  if (s === null) return { ok: true, value: null };
  if (!s || typeof s !== 'object') return { ok: false };
  const name = text(s.name, 80);
  const url = text(s.url, 200);
  if (!name) return { ok: false };
  if (url && !/^https?:\/\/place\.map\.kakao\.com\/\d+$/.test(url)) return { ok: false };
  const id = text(s.id, 30);
  if (id && !/^\d+$/.test(id)) return { ok: false };
  return { ok: true, value: { id, name, address: text(s.address, 200), phone: text(s.phone, 20), url: url.replace(/^http:/, 'https:') } };
}

const rowToPlan = (r) => ({
  place: r.place,
  variant: r.variant,
  visitDate: r.visit_date || null,
  spot: r.spot_json ? JSON.parse(r.spot_json) : null,
  updatedAt: r.updated_at,
});

export async function handlePlans(req, db, parts, who, json) {
  if (!who.account) return fail(json, 401, 'login_required', '로그인하면 저장할 수 있어요.');
  const user = who.id;
  const [res, place, variant] = parts;

  if (res === 'plans' && !place && req.method === 'GET') {
    const [plans, checks] = await db.batch([
      db.prepare('SELECT place, variant, visit_date, spot_json, updated_at FROM user_plans WHERE user_id = ?').bind(user),
      db.prepare('SELECT place, variant, checked FROM user_checks WHERE user_id = ?').bind(user),
    ]);
    const byKey = {};
    for (const c of checks.results) byKey[`${c.place}:${c.variant}`] = JSON.parse(c.checked);
    return json({ plans: plans.results.map(rowToPlan), checks: byKey });
  }

  if (!PLACES.includes(place)) return fail(json, 400, 'validation_error', '없는 장소예요.');

  if (res === 'plans' && req.method === 'PUT') {
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== 'object') return fail(json, 400, 'validation_error', '저장할 내용이 없어요.');
    const old = await db.prepare('SELECT place, variant, visit_date, spot_json, updated_at FROM user_plans WHERE user_id = ? AND place = ?').bind(user, place).first();
    const next = old ? rowToPlan(old) : { place, variant: 'a', visitDate: null, spot: null };

    if ('variant' in b) {
      if (!VARIANTS.includes(b.variant)) return fail(json, 400, 'validation_error', '상황을 다시 골라 주세요.');
      next.variant = b.variant;
    }
    if ('visitDate' in b) {
      if (b.visitDate !== null && (!isDate(b.visitDate) || b.visitDate < todayKst())) {
        return fail(json, 400, 'validation_error', '방문 날짜는 오늘 이후로 골라 주세요.');
      }
      next.visitDate = b.visitDate;
    }
    if ('spot' in b) {
      const s = cleanSpot(b.spot);
      if (!s.ok) return fail(json, 400, 'validation_error', '갈 곳 정보가 올바르지 않아요.');
      next.spot = s.value;
    }
    const at = new Date().toISOString();
    await db.prepare(
      `INSERT INTO user_plans (user_id, place, variant, visit_date, spot_json, updated_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, place) DO UPDATE SET variant = excluded.variant, visit_date = excluded.visit_date,
         spot_json = excluded.spot_json, updated_at = excluded.updated_at`)
      .bind(user, place, next.variant, next.visitDate, next.spot ? JSON.stringify(next.spot) : null, at).run();
    return json({ ...next, place, updatedAt: at });
  }

  if (res === 'plans' && req.method === 'DELETE') {
    await db.prepare('DELETE FROM user_plans WHERE user_id = ? AND place = ?').bind(user, place).run();
    return json({ ok: true });
  }

  if (res === 'checks' && req.method === 'PUT') {
    if (!VARIANTS.includes(variant)) return fail(json, 400, 'validation_error', '상황을 다시 골라 주세요.');
    const b = await req.json().catch(() => null);
    const list = Array.isArray(b?.checked) ? b.checked : null;
    if (!list || list.length > 30 || !list.every((k) => typeof k === 'string' && /^[di]\d{1,2}$/.test(k))) {
      return fail(json, 400, 'validation_error', '체크 항목이 올바르지 않아요.');
    }
    const at = new Date().toISOString();
    await db.prepare(
      `INSERT INTO user_checks (user_id, place, variant, checked, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, place, variant) DO UPDATE SET checked = excluded.checked, updated_at = excluded.updated_at`)
      .bind(user, place, variant, JSON.stringify([...new Set(list)]), at).run();
    return json({ ok: true });
  }

  return fail(json, 404, 'not_found', '없는 API예요.');
}
