// 앱 설정 (마이 > 설정): 이 기기 브라우저에 저장돼요.
import { useSyncExternalStore } from 'react';

const KEY = 'cheotgeoleum.settings';
export const FONT_SIZES = [
  { id: 'sm', name: '작게', zoom: 0.92 },
  { id: 'md', name: '보통', zoom: 1 },
  { id: 'lg', name: '크게', zoom: 1.12 },
  { id: 'xl', name: '아주 크게', zoom: 1.25 },
];
export const DEFAULTS = {
  fontSize: 'md',
  joystick: 'left',   // left: 왼손(조이스틱 왼쪽) / right: 오른손(조이스틱 오른쪽)
  voice: true,        // 상황극 대사 읽어주기
  rate: 1,            // 속도 0.5 ~ 2
  pitch: 1,           // 높낮이 0.5 ~ 2
  volume: 0.8,        // 음량 0 ~ 1
  sfx: true,          // 효과음
  vibrate: true,      // 진동 (실수 · 돌발 상황 · 완료 때, 지원하는 휴대폰만)
  motion: 'auto',     // 동작 줄이기: auto(기기 설정 따르기) | reduce(켜기) | full(끄기)
  favorites: [],      // 즐겨찾기한 장소 id
};

let state = (() => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...DEFAULTS }; }
})();
const subs = new Set();

const deviceReduce = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const deviceReducesMotion = deviceReduce;
export const isReducedMotion = () => (state.motion === 'reduce' || (state.motion !== 'full' && deviceReduce()));

const apply = () => {
  const html = document.documentElement;
  const z = FONT_SIZES.find((f) => f.id === state.fontSize)?.zoom || 1;
  html.style.setProperty('--app-zoom', String(z));
  html.classList.toggle('reduce-motion', isReducedMotion());
  html.classList.toggle('motion-ok', state.motion === 'full');
};
apply();
// 기기 설정이 바뀌면 바로 반영
window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => { apply(); state = { ...state }; subs.forEach((f) => f()); });

export const getSettings = () => state;
export function updateSettings(patch) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장이 막힌 브라우저 */ }
  apply();
  subs.forEach((f) => f());
}
export const resetSettings = () => updateSettings({ ...DEFAULTS, favorites: state.favorites });
export const toggleFavorite = (id) => {
  const f = state.favorites || [];
  updateSettings({ favorites: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] });
};

export function useSettings() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getSettings);
}
