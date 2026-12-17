// 돌발 상황 도감 · 배지 진행도
// 서버 DB(user_surprises · user_clears · user_badges)에 저장하고, 화면이 바로 바뀌도록 브라우저에도 같이 둬요.
import { useSyncExternalStore } from 'react';
import { ALL_SURPRISE_COUNT } from './data/surprises.js';
import { BADGE_DEFS } from './data/badges.js';
import { fetchProgress, loadCatalog, postBadges, postRun, postSurprise } from './api/game.js';

const KEY = 'cheotgeoleum.progress';
const EMPTY = { seen: {}, bestTotal: 0, clears: {}, badges: {} };
const RANK = { timeout: 0, bad: 1, ok: 2, best: 3 };

let state = (() => {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...EMPTY }; }
})();
let badgeDefs = BADGE_DEFS;
let total = ALL_SURPRISE_COUNT;
const subs = new Set();
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* */ }
  subs.forEach((f) => f());
};
const warn = (e) => console.warn('진행도 서버 저장 실패', e);

export const getProgress = () => state;
export const useProgress = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getProgress);
export const getBadges = () => badgeDefs;
export const getSurpriseTotal = () => total;

const PLACE_NAMES = { funeral: '장례식장', airport: '공항', er: '응급실', court: '법원', vote: '투표소', license: '운전면허시험장' };
export const placeName = (id) => PLACE_NAMES[id] || id;
export const builtInSeen = (s = state) => Object.keys(s.seen).filter((k) => !k.startsWith('story-')).length;

// 배지 조건 (src/data/badges.js 의 rule)
function check(rule, s, run) {
  switch (rule.type) {
    case 'bestTotal': return s.bestTotal >= rule.n;
    case 'placeClear': { const c = s.clears[rule.place]; return !!c && Math.max(c.real || 0, c.master || 0) >= 0.9; }
    case 'runMode': return !!run?.finished && run.mode === rule.mode;
    case 'runCalm': return !!run?.finished && run.calm >= rule.min;
    case 'runAllBest': return !!run?.finished && run.mode !== 'practice' && run.grades.length >= rule.min && run.grades.every((g) => g === 'best');
    case 'story': return Object.keys(s.seen).some((k) => k.startsWith('story-'));
    case 'collect': return builtInSeen(s) >= (rule.n || total);
    default: return false;
  }
}

const award = (run) => {
  const fresh = badgeDefs.filter((b) => !state.badges[b.id] && check(b.rule, state, run));
  if (fresh.length) {
    const now = new Date().toISOString();
    state = { ...state, badges: { ...state.badges, ...Object.fromEntries(fresh.map((b) => [b.id, now])) } };
    postBadges(fresh.map((b) => b.id)).catch(warn);
  }
  return fresh;
};

// 돌발 상황을 겪을 때마다 도감에 기록 → 새로 받은 배지 반환
export function recordSurprise(sp, place, grade) {
  const prev = state.seen[sp.id];
  const better = !prev || RANK[grade] > RANK[prev.best];
  state = {
    ...state,
    seen: { ...state.seen, [sp.id]: { n: (prev?.n || 0) + 1, best: better ? grade : prev.best, place, title: sp.title, story: sp.story || null, first: prev?.first || new Date().toISOString() } },
    bestTotal: state.bestTotal + (grade === 'best' ? 1 : 0),
  };
  postSurprise({ id: sp.id, place, title: sp.title, grade, story: sp.story || null }).catch(warn);
  const fresh = award(null);
  save();
  return fresh;
}

// 한 판이 끝났을 때 → 새로 받은 배지 반환
export function finishRun(run) {
  const c = state.clears[run.place] || {};
  state = { ...state, clears: { ...state.clears, [run.place]: { ...c, [run.mode]: Math.max(c[run.mode] || 0, run.ratio) } } };
  postRun({ place: run.place, mode: run.mode, ratio: run.ratio }).catch(warn);
  const fresh = award({ ...run, finished: true });
  save();
  return fresh;
}

// 서버에서 내 진행도를 받아 합쳐요 (다른 기기·브라우저 기록 포함). 서버에 없는 배지는 올려요.
export async function syncProgress() {
  const cat = await loadCatalog();
  badgeDefs = cat.badges;
  total = cat.total;
  let server = null;
  try { server = await fetchProgress(); } catch (e) { warn(e); }
  if (server) {
    const seen = { ...state.seen };
    for (const [id, r] of Object.entries(server.seen)) {
      const l = seen[id];
      seen[id] = !l ? r : { ...l, ...r, n: Math.max(l.n, r.n), best: RANK[l.best] > RANK[r.best] ? l.best : r.best };
    }
    const clears = { ...state.clears };
    for (const [p, m] of Object.entries(server.clears)) {
      clears[p] = { ...(clears[p] || {}) };
      for (const [k, v] of Object.entries(m)) clears[p][k] = Math.max(clears[p][k] || 0, v);
    }
    const missing = Object.keys(state.badges).filter((id) => !server.badges[id]);
    state = { seen, clears, bestTotal: Math.max(state.bestTotal, server.bestTotal), badges: { ...state.badges, ...server.badges } };
    postBadges(missing).catch(warn);
  }
  award(null);
  save();
  return state;
}
