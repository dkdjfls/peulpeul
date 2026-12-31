// 내 주변 장소 찾기 (PRD.md N3, DESIGN.md 부록 C)
//
//   GET /api/nearby?place=funeral&x=127.03&y=37.50   내 주변 장소
//   GET /api/nearby?place=funeral&q=강남구          동네 이름으로 찾기
//
// 개인정보: 내 위치 좌표는 소수점 둘째 자리(약 1km)로 한 번 더 뭉갠 뒤 카카오 검색에만 쓰고,
// 저장하지도 로그에 남기지도 않아요. 정확한 거리는 화면(휴대폰)이 계산해요.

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
