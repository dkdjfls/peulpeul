// 방문 준비: 내 주변 장소 · 방문 계획 · 준비물 체크 (backend/api/plans.js, DESIGN.md 8절)
// 저장은 로그인했을 때만 해요. 게스트는 화면 안에서만 쓰고 저장 요청을 보내지 않아요.
import { useSyncExternalStore } from 'react';
import { apiCall, hasApi } from './records.js';
import { getAuth } from './auth.js';

let state = { userId: null, plans: {}, checks: {} };
const subs = new Set();
const set = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
export const usePlans = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);

const canSave = () => hasApi && !!getAuth().user;

// 로그인한 사람의 방문 계획 · 체크를 불러와요 (로그아웃이면 비워요)
let loadingFor = null;
export async function loadPlans() {
  const user = getAuth().user;
  if (!hasApi || !user) { loadingFor = null; set({ userId: null, plans: {}, checks: {} }); return state; }
  if (loadingFor === user.id) return state;
  loadingFor = user.id;
  try {
    const r = await apiCall('/plans');
    const plans = {};
    for (const p of r.plans) plans[p.place] = p;
    set({ userId: user.id, plans, checks: r.checks || {} });
  } catch (e) {
    loadingFor = null;
    set({ userId: user.id }); // 못 불러와도 체크는 쓸 수 있게 (다음에 다시 불러와요)
    console.warn('방문 계획을 못 불러왔어요', e.message);
  }
  return state;
}

export async function savePlan(place, patch) {
  if (!canSave()) return null;
  const p = await apiCall(`/plans/${place}`, { method: 'PUT', body: JSON.stringify(patch) });
  set({ plans: { ...state.plans, [place]: p } });
  return p;
}

export async function deletePlan(place) {
  if (!canSave()) return;
  await apiCall(`/plans/${place}`, { method: 'DELETE' });
  const plans = { ...state.plans };
  delete plans[place];
  set({ plans });
}

// 체크는 0.5초 모아서 한 번 저장해요
const timers = {};
export function saveChecks(place, variant, keys, onError) {
  if (!canSave()) return;
  const k = `${place}:${variant}`;
  set({ checks: { ...state.checks, [k]: keys } });
  clearTimeout(timers[k]);
  timers[k] = setTimeout(() => {
    apiCall(`/checks/${place}/${variant}`, { method: 'PUT', body: JSON.stringify({ checked: keys }) })
      .catch((e) => onError?.(e));
  }, 500);
}

// 내 주변 장소 (서버 검색: 장례식장 · 응급실 · 법원 · 운전면허시험장)
export async function fetchNearby(place, { x, y, q }) {
  if (!hasApi) {
    const err = new Error('주변 찾기를 준비하고 있어요. 공식 사이트 버튼을 이용해 주세요.');
    err.status = 503;
    throw err;
  }
  const qs = new URLSearchParams({ place });
  if (q) qs.set('q', q);
  else { qs.set('x', x.toFixed(2)); qs.set('y', y.toFixed(2)); } // 약 1km로 뭉개서 보내요 (정확한 위치는 휴대폰 안에서만)
  const r = await apiCall(`/nearby?${qs}`);
  return r.places;
}
