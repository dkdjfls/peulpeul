// 상황극 평면도 그리기 규칙 (2026-12-16)
// 지도 데이터(gamePlaces.js, 서버 DB에도 같은 값)의 색을 그대로 칠하지 않고,
// 색의 밝기·채도·온도로 "무엇인지"를 읽어서 건축 평면도처럼 다시 그려요. 데이터는 바꾸지 않아요.

const hex = (c) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
};
// 밝기(대략) · 채도 · 따뜻한 색인지
const read = (c) => {
  const rgb = hex(c);
  if (!rgb) return { lum: 0.6, sat: 0, warm: false, hue: 0 };
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const sat = max === 0 ? 0 : (max - min) / max;
  let hue = 0;
  if (max !== min) {
    if (max === r) hue = ((g - b) / (max - min)) % 6;
    else if (max === g) hue = (b - r) / (max - min) + 2;
    else hue = (r - g) / (max - min) + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return { lum, sat, warm: r > b + 0.04, hue };
};

export const PLAN = {
  base: '#E6E5DE',   // 방 사이 통로·문틈 바닥
  wall: '#2C3445',   // 벽 (먹색으로 채워 그리는 건축 도면 방식)
  ink: '#1D2433',
  label: '#5E6573',
  grid: 'rgba(29, 36, 51, 0.045)',
  pass: '#1E7A4F',
};

// 바닥 격자: 평면도 위라서 쓰는 질감 (실제 도면의 모눈)
export const gridBg = (size = 20) =>
  `linear-gradient(${PLAN.grid} 1px, transparent 1px) 0 0 / ${size}px ${size}px, linear-gradient(90deg, ${PLAN.grid} 1px, transparent 1px) 0 0 / ${size}px ${size}px`;

// 방 바닥색: 데이터 색의 온도만 살리고 아주 옅게
export function roomFill(color, name = '') {
  const { lum, sat, warm, hue } = read(color);
  if (/복도/.test(name)) return '#ECEBE5';
  if (sat > 0.06 && !warm && hue > 60 && hue < 170) return '#EAF1E6'; // 초록 (코스·야외)
  if (sat > 0.05 && warm && hue < 20) return '#FBEFEC';                // 분홍 (분류소)
  if (!warm) return '#EEF1F6';                                          // 차가운 색 (진료·심사)
  return lum < 0.8 ? '#F1F0EA' : '#F8F7F2';                             // 따뜻한 색: 로비는 조금 어둡게
}

// 바닥 표시(부딪히지 않는 것) 중 드나드는 곳
export const isDoor = (name = '') => /입구|출구|정문|출입구/.test(name);

// 시설물 모양: { box: 스타일, text: 글자색, lane: 도로 중앙선 여부 }
export function fixLook(f) {
  const [, , w, h, name, color, solid] = f;
  const { lum, sat, warm } = read(color);
  const base = { borderRadius: 3 };
  if (!solid) {
    if (isDoor(name)) {
      return { box: { ...base, background: '#FFFFFF', border: `1.5px solid ${PLAN.pass}`, borderRadius: 6 }, text: PLAN.pass };
    }
    if (!name) { // 이름 없는 바닥 띠: 주행 코스 같은 길
      return { box: { borderRadius: 2, background: '#4A5263' }, text: '#FFFFFF', lane: w > h ? 'h' : 'v' };
    }
    return { box: { ...base, background: 'rgba(255,255,255,0.55)', border: `1.5px dashed ${PLAN.label}` }, text: PLAN.ink };
  }
  if (String(color).toUpperCase() === '#F2B84B') { // 시험차
    return { box: { borderRadius: 7, background: '#F2B84B', border: `1.5px solid ${PLAN.ink}` }, text: PLAN.ink };
  }
  if (lum < 0.3) { // 제단·투표함·판사석처럼 무게 있는 것
    return { box: { ...base, background: PLAN.wall }, text: '#FFFFFF' };
  }
  if (sat > 0.45) { // 면세점·탑승구·자동심사대: 고유색은 테두리와 글자로만
    return { box: { ...base, background: '#FFFFFF', border: `1.5px solid ${color}` }, text: color };
  }
  if (lum > 0.92) { // 침대·기표대
    return { box: { ...base, background: '#FFFFFF', border: '1.5px solid #B9BCC4' }, text: PLAN.ink };
  }
  if (lum > 0.6) { // 의자·탁자·벤치
    return { box: { ...base, background: '#E3E1D8', border: '1px solid #C4C7C0' }, text: PLAN.ink };
  }
  if (warm) { // 접수대·창구: 흰 상판 + 먹색 테두리
    return { box: { ...base, background: '#FFFFFF', border: `1.5px solid ${PLAN.ink}` }, text: PLAN.ink };
  }
  // 장비(CT·X-ray·키오스크·좌석)
  return { box: { ...base, background: '#DDE2EA', border: '1.5px solid #3A4356' }, text: PLAN.ink };
}

// 사람 이름표가 이름 있는 시설물과 겹치면 동그라미 위로 올려요
// 사람이 아니라 물건 앞에서 하는 단계 (영정·기표소·투표함): 사람 모양 대신 "여기서 하기" 표시
export const isObjectStop = (n) => /영정|기표소|투표함/.test(n.n);

export function labelAbove(n, fixes) {
  if (n.y - 40 < 0) return false; // 지도 맨 위: 위로 올리면 밖으로 나가요
  const w = Math.max(40, n.n.length * 10 + 12);
  const box = [n.x - w / 2, n.y + 14, w, 16];
  const hit = (r) => r[4] && box[0] < r[0] + r[2] && box[0] + box[2] > r[0] && box[1] < r[1] + r[3] && box[1] + box[3] > r[1];
  return fixes.some(hit);
}

// 방 이름은 기본으로 왼쪽 위. 사람 이름표·이름 있는 시설물과 겹치면 왼쪽 아래로 옮겨요
const overlap = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
const npcLabelBox = (n, fixes) => {
  const w = Math.max(40, n.n.length * 10 + 12);
  return labelAbove(n, fixes) ? [n.x - w / 2, n.y - 37, w, 16] : [n.x - w / 2, n.y + 14, w, 16];
};
export function roomLabelAtBottom(r, npcs, fixes) {
  const top = [r[0] + 9, r[1] + 7, String(r[4]).length * 11 + 4, 14];
  const hits = (box) => npcs.some((n) => overlap(box, npcLabelBox(n, fixes)) || overlap(box, [n.x - 15, n.y - 15, 30, 30]))
    || fixes.some((f) => f[4] && overlap(box, f));
  if (!hits(top)) return false;
  const bottom = [top[0], r[1] + r[3] - 21, top[2], 14];
  return !hits(bottom);
}
