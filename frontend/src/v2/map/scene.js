// 3D 지도 장면. 지도 화면을 열 때만 불러와요. 좌표 100 = 1칸
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, Scene, SphereGeometry, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mapOf, routeOf } from './places.js';

const C = { floor: '#D9DCE1', edge: '#DDE0E5', wall: '#DFE2E7', white: '#F7F6F3', cream: '#EBD592', seat: '#EFBE3C', coral: '#F0A08C', dark: '#3A3F49', steel: '#AEB6C1', green: '#7FC98B', pot: '#F3EFE6', path: '#E8B829', road: '#8E96A1', blue: '#A9C8E4' };

function furnish(add, map) {
  const box = (x, y, w, d, h, c, lift = 0, r = 3) => add(new RoundedBoxGeometry(w / 100, h / 100, d / 100, 2, Math.min(r, w / 2.1, d / 2.1, h / 2.1) / 100), c, x + w / 2, lift + h / 2, y + d / 2);
  const ball = (x, y, z, r, c) => add(new SphereGeometry(r / 100, 18, 14), c, x, z, y);
  const pole = (x, y, r, h, c, lift = 0) => add(new CylinderGeometry(r / 100, r / 100, h / 100, 20), c, x, lift + h / 2, y);
  const counter = (x, y, w, d) => { box(x, y, w, d, 20, C.white); box(x - 2, y - 2, w + 4, d + 4, 4, C.cream, 20, 2); };
  const screen = (x, y, w, h = 20, lift = 14) => { box(x, y, w, 5, h, C.dark, lift, 2); };
  const suitcase = (x, y, c) => box(x, y, 12, 9, 15, c, 10);
  const car = (x, y, w, d, c) => { box(x, y, w, d, 13, c, 4, 6); box(x + w * 0.22, y + 3, w * 0.5, d - 6, 11, C.blue, 15, 5); for (const [i, j] of [[0.2, 0], [0.78, 0], [0.2, 1], [0.78, 1]]) { const m = pole(x + w * i, y + d * j, 5, 4, C.dark); m.rotation.x = Math.PI / 2; m.position.y = 0.05; } };

  for (const [x, y, w, d, name, col, solid] of map.fixes) {
    if (name.includes('제단')) {
      box(x, y, w, d, 16, C.white); box(x + 12, y + 2, w - 24, d * 0.5, 12, C.cream, 16);
      box(x + w / 2 - 17, y + 4, 34, 5, 40, C.dark, 26, 2); box(x + w / 2 - 12, y + 7.5, 24, 3, 30, C.white, 31, 1);
      for (const i of [10, w - 10]) { pole(x + i, y + 12, 4, 20, C.white, 16); ball(x + i, y + 12, 40, 5, C.seat); }
      for (const i of [26, 36, w - 36, w - 26]) ball(x + i, y + 28, 22, 6, C.white);
    } else if (name === '투표함') { box(x + 8, y + 4, w - 16, d - 8, 34, C.white); box(x + 5, y + 1, w - 10, d - 2, 6, C.seat, 34); box(x + w / 2 - 10, y + d / 2 - 1.500, 20, 3, 1.5, C.dark, 40, 0.5);
    } else if (name === '기표') { box(x, y, w, 4, 46, C.white); box(x, y, 4, d * 0.7, 46, C.white); box(x + w - 4, y, 4, d * 0.7, 46, C.white); box(x + 4, y + 6, w - 8, 18, 22, C.cream);
    } else if (name === '시험차') car(x, y, w, d, col === '#F2B84B' && x > 150 ? C.coral : C.white);
    else if (name === '경사로') { box(x, y, w, d, 5, C.steel, 0, 1); box(x + w * 0.25, y, w * 0.5, d, 8, C.steel, 2, 2);
    } else if (name === 'CT') { box(x + 8, y + 14, w - 16, d - 8, 12, C.white); const t = add(new TorusGeometry(0.2, 0.08, 14, 28), C.white, x + w / 2, 26, y + 12); t.castShadow = true;
    } else if (name === 'X-ray') { box(x, y + 4, w, d - 8, 10, C.dark, 4, 2); box(x + w * 0.3, y, w * 0.4, d, 34, C.white); suitcase(x + 6, y + 8, C.seat); suitcase(x + w - 20, y + 8, C.coral);
    } else if (name.includes('수취대')) { box(x, y, w, d, 10, C.steel, 0, 9); box(x + 14, y + 12, w - 28, d - 24, 16, C.white, 0, 6); suitcase(x + 16, y + 1, C.seat); suitcase(x + 66, y + 1, C.blue); suitcase(x + 104, y + d - 10, C.coral);
    } else if (name.includes('자동출입국')) for (let i = 0; i <= 4; i++) box(x + (w - 6) * i / 4, y, 6, d, 22, i % 2 ? C.cream : C.white);
    else if (name === '엘리베이터') { box(x, y, w, d, 50, C.wall); for (const i of [0.12, 0.52]) box(x + w * i, y + d - 1, w * 0.36, 3, 38, C.steel, 2, 1);
    } else if (name === '키오스크') { box(x + 10, y + 8, w - 20, 10, 24, C.white); screen(x + 8, y + 17, w - 16, 16, 20);
    } else if (name.includes('모니터')) { counter(x, y, w * 0.5, d); screen(x + w * 0.58, y + 6, w * 0.42, 28, 16);
    } else if (name === '사건 목록') box(x, y, w, 4, 34, C.white, 6);
    else if (name === '판사석') { box(x, y, w, d, 30, C.white); box(x - 3, y + d - 8, w + 6, 10, 5, C.cream, 30, 2); for (const i of [0.22, 0.5, 0.78]) box(x + w * i - 11, y + 2, 22, 7, 24, C.cream, 30);
    } else if (name === '시력검사') { box(x, y, w, d * 0.5, 16, C.white); box(x + w - 22, y - 6, 18, 4, 40, C.white, 8); ball(x + 16, y + 10, 22, 6, C.dark);
    } else if (name.includes('탑승구')) { counter(x + 20, y + 4, w - 40, 18); screen(x + w / 2 - 22, y, 44, 16, 32);
    } else if (name === '면세점') { box(x, y, w, d * 0.5, 34, C.white); box(x, y + d * 0.5, w, 3, 5, C.seat, 29, 1); for (let i = 0; i < 6; i++) box(x + 8 + i * 18, y + d * 0.5, 9, 7, 12, [C.coral, C.seat, C.blue][i % 3], 12);
    } else if (!solid && h12(d) && !col.startsWith('#9A')) box(x, y - 4, w, 12, 2, C.cream, 0, 1);
    else if (col === '#9A9A9A') add(new BoxGeometry(w / 100, 0.02, d / 100), C.road, x + w / 2, 1, y + d / 2, true);
    else if (!name && col === '#FFFFFF') { box(x, y, w, d, 12, C.white); box(x + 1, y + d * 0.36, w - 2, d * 0.62, 6, C.cream, 11); box(x + 5, y + 4, w - 10, 10, 5, C.white, 12);
    } else if (!name && col === '#C9B48E' && d >= 30) { box(x + 6, y + 5, w - 12, d - 10, 14, C.white); for (const [i, j] of [[4, -9], [w - 18, -9], [4, d - 5], [w - 18, d - 5]]) box(x + i, y + j, 14, 14, 7, C.coral);
    } else if ((!name && d <= 16 && col === '#C9B48E') || name === '참관' || name === '') {
      if (d > w) for (let j = 4; j + 16 <= d; j += 26) box(x + 6, y + j, 18, 18, 11, C.seat);
      else if (col === '#C9B48E') for (let i = 2; i + 18 <= w; i += 24) box(x + i, y, 18, 14, 11, C.seat);
      else box(x, y, w, d, d < 8 ? 14 : 22, C.white);
    } else if (name === '학과 PC') for (let i = 2; i + 18 <= w; i += 24) { box(x + i, y, 20, 14, 14, C.white); screen(x + i + 2, y + 3, 16, 12, 14); }
    else counter(x, y, w, d);
  }
  for (const [x, y] of map.plants) { pole(x, y, 6, 9, C.pot); ball(x, y, 18, 10, C.green); ball(x + 4, y + 3, 26, 6, C.green); }
}
const h12 = (d) => d <= 14;

function build(mapId, ids) {
  const map = mapOf(mapId);
  const g = new Group(); const mats = {};
  const mat = (c) => (mats[c] ||= new MeshStandardMaterial({ color: c, roughness: 0.82 }));
  const add = (geo, c, x, y, z, flat) => { const m = new Mesh(geo, mat(c)); m.position.set((x - 195) / 100, y / 100, (z - 280) / 100); m.castShadow = !flat; m.receiveShadow = true; g.add(m); return m; };
  const wall = (x, y, w, d, h, c) => add(new RoundedBoxGeometry(w / 100, h / 100, d / 100, 2, 0.025), c, x + w / 2, h / 2, y + d / 2);
  add(new RoundedBoxGeometry(4.3, 0.2, 6, 4, 0.09), C.edge, 195, -10, 280);
  add(new PlaneGeometry(3.96, 5.66), C.floor, 195, 0.3, 280, true).rotation.x = -Math.PI / 2;
  wall(-14, -14, 418, 13, 30, C.edge); wall(-14, 561, 418, 13, 16, C.edge); wall(-14, -14, 13, 588, 30, C.edge); wall(391, -14, 13, 588, 30, C.edge);
  for (const w of map.walls) wall(...w, 30, C.wall);
  furnish(add, map);
  // 길: 같은 곳을 두 번 지나도 한 번만 그려요
  const seen = new Set();
  for (const leg of routeOf(map, ids)) {
    for (let i = 1; i < leg.length; i++) {
      const [a, b] = [leg[i - 1], leg[i]].sort((p, q) => p[0] - q[0] || p[1] - q[1]); const key = `${a}|${b}`;
      if (seen.has(key)) continue; seen.add(key);
      add(new RoundedBoxGeometry((b[0] - a[0] + 9) / 100, 0.02, (b[1] - a[1] + 9) / 100, 2, 0.009), C.path, (a[0] + b[0]) / 2, 1.6 + seen.size * 0.01, (a[1] + b[1]) / 2, true).castShadow = false;
    }
  }
  return { g, map };
}

const YAW = -0.21; const PITCH = 0.98; const FOV = 24;
export const LIMIT = 0.35; // 좌우로 ±20도

// 카메라 자세. WebGL 없이도 이름표 위치를 계산할 수 있어요.
export function poser(w, h) {
  const cam = new PerspectiveCamera(FOV, w / h, 0.1, 60);
  const v = new Vector3();
  const place = (o) => {
    cam.position.set(o.x + Math.sin(YAW + o.turn) * Math.cos(PITCH) * -o.dist * -1, o.y + Math.sin(PITCH) * o.dist, o.z + Math.cos(YAW + o.turn) * Math.cos(PITCH) * o.dist);
    cam.lookAt(o.x, o.y, o.z); cam.updateMatrixWorld();
  };
  const whole = { x: 0, y: 0, z: 0.02, turn: 0, dist: 16 };
  // 판 전체가 화면에 꽉 차는 거리
  let lo = 6; let hi = 40;
  for (let i = 0; i < 24; i++) {
    whole.dist = (lo + hi) / 2; place(whole);
    const fits = [[-2.16, -3.02], [2.16, -3.02], [-2.16, 3.02], [2.16, 3.02]].every(([x, z]) => { v.set(x, 0.1, z).project(cam); return Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.87; });
    if (fits) hi = whole.dist; else lo = whole.dist;
  }
  whole.dist = hi; place(whole);
  return {
    cam, place, whole,
    near: (p) => ({ x: (p.x - 195) / 100, y: 0.1, z: (p.y - 280) / 100, turn: 0, dist: whole.dist * 0.5 }),
    screen: (p) => { v.set((p.x - 195) / 100, 0.04, (p.y - 280) / 100).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; },
  };
}

// canvas에 그려요. WebGL을 못 쓰면 오류가 나요 (부르는 쪽에서 그림으로 바꿔요)
export function start(canvas, mapId, ids, w, h) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) throw new Error('no webgl');
  const r = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  r.setSize(w, h, false);
  r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const { g } = build(mapId, ids);
  scene.add(g);
  scene.add(new HemisphereLight('#FFFFFF', '#C4CAD3', 1.95));
  const sun = new DirectionalLight('#FFF6E6', 1.8);
  sun.position.set(-3.2, 7, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.02; sun.shadow.intensity = 0.55;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  scene.add(sun);
  // 판 아래 부드러운 그림자
  const soft = document.createElement('canvas'); soft.width = 128; soft.height = 128;
  const x = soft.getContext('2d'); const gr = x.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(43,49,59,.34)'); gr.addColorStop(1, 'rgba(43,49,59,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(soft);
  const under = new Mesh(new PlaneGeometry(5.7, 7.3), new MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, color: '#000000' }));
  under.rotation.x = -Math.PI / 2; under.position.set(0.1, -0.3, 0.1); scene.add(under);
  r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; // 물건은 움직이지 않아서 그림자는 한 번만 계산해요
  return {
    draw: (cam) => r.render(scene, cam),
    stop: () => { scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); tex.dispose(); r.dispose(); r.forceContextLoss(); },
  };
}
