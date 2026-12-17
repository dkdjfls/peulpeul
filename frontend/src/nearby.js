// 내 위치와 거리 계산 (휴대폰 안에서만 써요. 정확한 좌표는 저장하지도 서버로 보내지도 않아요)

// 브라우저 위치 (5초 안에 못 받으면 실패)
export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('unsupported')); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ x: p.coords.longitude, y: p.coords.latitude }),
      (e) => reject(e),
      { enableHighAccuracy: false, timeout: 5000, maximumAge: 5 * 60 * 1000 },
    );
  });
}

// 두 지점 사이 거리 (미터, 하버사인 공식)
export function distance(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.y - a.y);
  const dLng = rad(b.x - a.x);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.y)) * Math.cos(rad(b.y)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const formatDistance = (m) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)}km`);

// 가까운 순 n곳 (내 위치가 없으면 받은 순서 그대로)
export function nearest(list, me, n = 5) {
  if (!me) return list.slice(0, n).map((p) => ({ ...p, dist: null }));
  return list.map((p) => ({ ...p, dist: distance(me, p) })).sort((a, b) => a.dist - b.dist).slice(0, n);
}

// D-day (한국 시간 기준)
export const todayKst = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
export function dday(date) {
  const diff = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${todayKst()}T00:00:00Z`)) / 864e5);
  return diff;
}
export const formatDate = (date) => { const [, m, d] = date.split('-').map(Number); return `${m}월 ${d}일`; };
