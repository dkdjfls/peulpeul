// 지도 배치. 방·벽·가구 좌표는 data/gamePlaces.js(390x560)를 쓰고, 여기에는 이름표와 꾸밈만 있어요.
import { GAME_PLACES } from '../../data/gamePlaces.js';

const ARRIVAL = { start: [195, 14],
  walls: [[0, 130, 150, 10], [240, 130, 150, 10], [0, 230, 150, 10], [240, 230, 150, 10], [0, 410, 150, 10], [240, 410, 150, 10]],
  fixes: [[262, 34, 100, 24, '검역대', '', 1], [140, 170, 36, 34, '', '#6B7A8C', 1], [214, 170, 36, 34, '', '#6B7A8C', 1], [280, 172, 90, 22, '자동출입국심사대', '', 1],
    [36, 282, 140, 40, '수하물 수취대', '', 1], [214, 282, 140, 40, '수하물 수취대', '', 1], [36, 446, 90, 24, '세관', '', 1], [150, 548, 90, 12, '출입구', '', 0]], npcs: [] };

const LABELS = {
  funeral: { guide: '안내 데스크', desk: '접수대', altar: '영정 앞', host: '상주 자리', helper: '접객실' },
  airport: { check: '체크인', sec: '보안검색', imm: '출국심사', duty: '면세점', gate: '탑승구' },
  arrival: { walk: ['도착 통로', 90, 60], quar: ['검역', 310, 84], arr: ['입국심사', 195, 200], bag: ['짐 찾기', 106, 350], customs: ['세관', 80, 496], out: ['입국장', 300, 510] },
  er: { door: ['입구', 130, 528], rec: '접수', tri: '분류소', wait: '대기실', doc: '진료', rad: '영상 검사', pay: '수납' },
  court: { guard: '보안검색', info: '안내 모니터', lift: ['엘리베이터', 335, 372], clerk: '법정 앞', viewer: '방청석', judge: ['증인석', 195, 122] },
  vote: { door: ['입구', 50, 520], id: '신분 확인', roll: '명부', paper: '투표용지', booth: '기표소', box: '투표함', exit: ['출구', 50, 24] },
  license: { rec: '접수', eye: '적성검사', exam: '학과시험', course: '기능시험', road: '도로주행', issue: '발급' },
};
// 이름표를 아래에 달 자리 (위에 달면 제단·기표소 같은 물건을 가려요)
const BELOW = ['altar', 'guide', 'booth', 'box', 'rad', 'gate', 'duty', 'judge', 'eye', 'course'];
const PLANTS = {
  funeral: [[24, 420], [366, 420], [176, 278]], airport: [[24, 536], [366, 346], [24, 124]], arrival: [[24, 536], [366, 396], [24, 150]], er: [[24, 346], [234, 246], [372, 540]],
  court: [[24, 536], [366, 536], [24, 326]], vote: [[366, 536], [24, 160], [366, 200]], license: [[366, 356], [366, 530], [226, 530], [300, 160], [186, 200]],
};

export const mapOf = (id) => {
  const g = id === 'arrival' ? ARRIVAL : GAME_PLACES[id];
  const at = {};
  for (const [k, v] of Object.entries(LABELS[id])) {
    if (Array.isArray(v)) at[k] = { label: v[0], x: v[1], y: v[2] };
    else { const n = g.npcs.find((o) => o.id === k); at[k] = { label: v, x: n.x, y: n.y }; }
  }
  for (const k of BELOW) if (at[k]) at[k].below = true;
  return { start: g.start, walls: g.walls, fixes: g.fixes, at, plants: PLANTS[id] };
};

// 길 찾기: 벽과 가구를 피해 가로·세로로만 가요 (10칸 격자, 꺾임이 적은 길)
const W = 39; const H = 56;
export function routeOf(map, ids) {
  const cost = new Float32Array(W * H).fill(1);
  const block = (x, y, w, h, pad, v) => {
    for (let j = Math.max(0, Math.floor((y - pad) / 10)); j < Math.min(H, Math.ceil((y + h + pad) / 10)); j++) {
      for (let i = Math.max(0, Math.floor((x - pad) / 10)); i < Math.min(W, Math.ceil((x + w + pad) / 10)); i++) cost[j * W + i] = Math.max(cost[j * W + i], v);
    }
  };
  const solid = [...map.walls, ...map.fixes.filter((f) => f[6])];
  solid.forEach((f) => block(f[0], f[1], f[2], f[3], 10, 4));
  solid.forEach((f) => block(f[0], f[1], f[2], f[3], 0, 400));
  const cell = ([x, y]) => [Math.min(W - 1, Math.max(0, Math.floor(x / 10))), Math.min(H - 1, Math.max(0, Math.floor(y / 10)))];
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const find = (a, b) => {
    const N = W * H * 4; const dist = new Float32Array(N).fill(Infinity); const prev = new Int32Array(N).fill(-1); const done = new Uint8Array(N);
    const heap = [];
    const push = (c, k) => { let i = heap.push([c, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0]; const l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    for (let d = 0; d < 4; d++) { const k = (a[1] * W + a[0]) * 4 + d; dist[k] = 0; push(0, k); }
    while (heap.length) {
      const [c, k] = pop(); if (done[k]) continue; done[k] = 1;
      const d = k & 3; const p = k >> 2; const x = p % W; const y = (p / W) | 0;
      if (x === b[0] && y === b[1]) { const out = []; for (let q = k; q >= 0; q = prev[q]) out.push([(q >> 2) % W, ((q >> 2) / W) | 0]); return out.reverse(); }
      for (let e = 0; e < 4; e++) {
        const nx = x + D[e][0]; const ny = y + D[e][1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nk = (ny * W + nx) * 4 + e; const nc = c + cost[ny * W + nx] + (e === d ? 0 : 5);
        if (nc < dist[nk]) { dist[nk] = nc; prev[nk] = k; push(nc, nk); }
      }
    }
    return [a, b];
  };
  const stops = [map.start, ...ids.map((i) => [map.at[i].x, map.at[i].y])].map(cell);
  const legs = [];
  for (let i = 1; i < stops.length; i++) {
    const path = find(stops[i - 1], stops[i]);
    // 꺾이는 곳만 남겨요
    legs.push(path.filter((p, k) => !k || k === path.length - 1 || (path[k - 1][0] !== path[k + 1][0] && path[k - 1][1] !== path[k + 1][1])).map(([x, y]) => [x * 10 + 5, y * 10 + 5]));
  }
  return legs;
}
