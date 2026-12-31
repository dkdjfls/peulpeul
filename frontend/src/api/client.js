// 서버(/api) 호출. 서버에는 문의 · 소식 · 주변 찾기 · 관리자 기능만 있어요.
const API = import.meta.env.VITE_API_URL;
const UID = 'cheotgeoleum.uid'; // 예전 이름 그대로: 바꾸면 이미 보낸 문의의 답변을 볼 수 없어요

let memUid;
const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''));
export function getUserId() {
  try {
    let id = localStorage.getItem(UID);
    if (!id) { id = makeId(); localStorage.setItem(UID, id); }
    return id;
  } catch { return (memUid ||= makeId()); }
}
export const hasApi = !!API;

// 관리자로 로그인한 휴대폰 표시. 설정에 '관리자' 줄을 보일지만 정해요. 권한은 서버가 매번 따로 확인해요
const ADMIN = 'peulpeul.admin';
export const wasAdmin = () => { try { return localStorage.getItem(ADMIN) === '1'; } catch { return false; } };
export const markAdmin = (on) => { try { if (on) localStorage.setItem(ADMIN, '1'); else localStorage.removeItem(ADMIN); } catch { /* 저장이 막힌 브라우저 */ } };

export async function api(path, { body, ...opts } = {}) {
  const fail = (message, status) => Object.assign(new Error(message), { status });
  if (!API) throw fail('지금은 연결할 수 없어요. 잠시 후 다시 시도해 주세요.', 503);
  let res;
  try {
    res = await fetch(`${API}${path}`, { ...opts, method: opts.method || (body ? 'POST' : 'GET'), body: body && JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', 'X-User-Id': getUserId() }, signal: AbortSignal.timeout?.(10000) });
  } catch { throw fail('인터넷 연결을 확인하고 다시 시도해 주세요.', 0); }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw fail(data?.error || '지금은 연결할 수 없어요. 잠시 후 다시 시도해 주세요.', res.status);
  return data;
}

// 약 1km로 뭉갠 위치만 보내요. 정확한 거리는 휴대폰 안에서 계산해요.
export const fetchNearby = (place, { x, y, q }) => {
  const qs = new URLSearchParams(q ? { place, q } : { place, x: x.toFixed(2), y: y.toFixed(2) });
  return api(`/nearby?${qs}`).then((r) => r.places);
};
