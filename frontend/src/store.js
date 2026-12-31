// 방문 · 체크 · 연습 기록: 이 브라우저에만 저장해요 (PRD.md N14, DESIGN.md 6절)
import { useSyncExternalStore } from 'react';
import { VARIANTS } from './data/variants.js';

const KEY = 'peulpeul.v2';
const EMPTY = { version: 2, onboarded: false, visits: [], practice: {}, retry: [], cards: {} };

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
  && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

export function cleanSpot(s) {
  if (!s || typeof s !== 'object' || !str(s.name, 80)) return null;
  const url = str(s.url, 200);
  return { id: str(s.id, 30), name: str(s.name, 80), address: str(s.address, 200), phone: str(s.phone, 20).replace(/[^\d+\-]/g, ''),
    url: /^https:\/\/place\.map\.kakao\.com\/\d+$/.test(url) ? url : '' };
}

const ints = (l) => (Array.isArray(l) ? l.filter(Number.isInteger).slice(0, 20) : []);
function cleanVisit(v) {
  if (!v || !Object.hasOwn(VARIANTS, v.place) || !str(v.id, 60)) return null;
  const checked = {};
  for (const [k, list] of Object.entries(obj(v.checked))) {
    if (Array.isArray(list)) checked[str(k, 2)] = list.filter((x) => /^[di]\d{1,2}$/.test(x)).slice(0, 30);
  }
  return {
    id: str(v.id, 60), place: v.place,
    variant: VARIANTS[v.place].some((x) => x.id === v.variant) ? v.variant : 'a',
    date: isDate(v.date) ? v.date : null,
    spot: cleanSpot(v.spot), checked, stepsSeen: !!v.stepsSeen,
    go: { step: Math.max(1, Math.min(20, Math.trunc(+obj(v.go).step) || 1)), skipped: ints(v.go?.skipped), stuck: ints(v.go?.stuck) },
    result: ['good', 'lost', 'different'].includes(v.result) ? v.result : null,
    createdAt: str(v.createdAt, 30),
  };
}

const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(+v) || min));
const cleanEach = (o, okKey, f) => Object.fromEntries(Object.entries(obj(o)).filter(([k]) => okKey(k)).slice(0, 100).map(([k, v]) => [k, f(obj(v))]));
// 연습: on 하던 중, step 지나온 장소 수, wrong 이번 판에 틀린 것, sur 이번 판의 돌발 상황
const cleanPractice = (p) => ({ on: !!p.on, mode: p.mode === 'real' ? 'real' : 'hint', step: int(p.step, 0, 20), done: int(p.done, 0, 9999), clean: !!p.clean,
  wrong: (Array.isArray(p.wrong) ? p.wrong : []).map((x) => str(x, 20)).filter(Boolean).slice(0, 30), sur: p.sur && typeof p.sur === 'object' ? { id: str(p.sur.id, 20), at: str(p.sur.at, 20), seen: !!p.sur.seen } : null });
const cleanRetry = (r) => (r && Object.hasOwn(VARIANTS, r.place) && str(r.key, 20) ? { place: r.place, key: str(r.key, 20), choice: str(r.choice, 300), best: str(r.best, 300), at: str(r.at, 30) } : null);

// 저장된 값이나 보관 파일을 믿지 않고 모양을 맞춰요. 우리 파일이 아니면 null
export function cleanData(d) {
  if (!d || typeof d !== 'object' || d.version !== 2 || !Array.isArray(d.visits)) return null;
  return { version: 2, onboarded: !!d.onboarded, visits: d.visits.slice(0, 200).map(cleanVisit).filter(Boolean),
    practice: cleanEach(d.practice, (k) => Object.hasOwn(VARIANTS, k), cleanPractice), retry: (Array.isArray(d.retry) ? d.retry : []).slice(-200).map(cleanRetry).filter(Boolean),
    cards: cleanEach(d.cards, (k) => /^[a-z]-[a-z]{2,12}$/.test(k), (c) => ({ count: int(c.count, 1, 9999), best: ['best', 'ok', 'bad'].includes(c.best) ? c.best : 'bad' })) };
}

const read = () => { try { return cleanData(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } };
let state = read() || EMPTY;
let blocked = false; // 저장이 막힌 브라우저
const subs = new Set();
const tell = () => subs.forEach((f) => f());

export const getData = () => state;
export const isBlocked = () => blocked;
const sub = (f) => { subs.add(f); return () => subs.delete(f); };
export const useData = () => useSyncExternalStore(sub, getData);
export const useBlocked = () => useSyncExternalStore(sub, isBlocked);

export function update(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); blocked = false; } catch { blocked = true; }
  tell();
}
// 다른 탭에서 바꾼 내용을 바로 따라가요 (서로 덮어쓰지 않게)
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { state = read() || EMPTY; tell(); } });

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);
export function addVisit({ place, variant = 'a', date = null }) {
  const v = cleanVisit({ id: newId(), place, variant, date, createdAt: new Date().toISOString() });
  update((s) => ({ visits: [...s.visits, v] }));
  return v;
}
export const updateVisit = (id, patch) => update((s) => ({
  visits: s.visits.map((v) => {
    if (v.id !== id) return v;
    // 하려는 일이 바뀌면 순서가 달라져서 따라가기는 처음부터
    const reset = patch.variant && patch.variant !== v.variant ? { stepsSeen: false, go: { step: 1, skipped: [], stuck: [] } } : {};
    return { ...v, ...reset, ...patch };
  }),
}));
// 다시 볼 것: 같은 항목은 한 번만 (연습과 따라가기가 같이 써요)
export const addRetry = (items) => update((s) => {
  const at = new Date().toISOString();
  const same = (a, b) => a.place === b.place && a.key === b.key;
  return { retry: [...s.retry.filter((r) => !items.some((i) => same(i, r))), ...items.map((i) => ({ choice: '', ...i, at }))].slice(-200) };
});
export const dropRetry = (place, key) => update((s) => ({ retry: s.retry.filter((r) => !(r.place === place && r.key === key)) }));
export const setPractice = (place, patch) => update((s) => ({ practice: { ...s.practice, [place]: { ...cleanPractice(obj(s.practice[place])), ...patch } } }));
// 돌발 카드: 만난 횟수와 가장 좋았던 결과
const RANK = ['bad', 'ok', 'best'];
export const addCard = (id, grade) => update((s) => {
  const c = s.cards[id];
  return { cards: { ...s.cards, [id]: { count: (c?.count || 0) + 1, best: RANK[Math.max(RANK.indexOf(grade), RANK.indexOf(c?.best))] } } };
});
export const replaceAll = (d) => update({ ...EMPTY, ...d });
export const clearAll = () => update({ ...EMPTY });
export const removeVisit = (id) => update((s) => ({ visits: s.visits.filter((v) => v.id !== id) }));
