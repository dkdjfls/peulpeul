// 돌발 상황 · 배지 · 도감 서버 연결. 서버(VITE_API_URL)가 없거나 실패하면 앱에 들어 있는 데이터를 써요.
import { SURPRISES } from '../data/surprises.js';
import { BADGE_DEFS } from '../data/badges.js';
import { apiCall, hasApi } from './records.js';

let catalog = null;

// { byPlace: { funeral: [...] }, total, badges: [...] }
export async function loadCatalog() {
  if (catalog) return catalog;
  const local = { byPlace: SURPRISES, total: count(SURPRISES), badges: BADGE_DEFS };
  if (!hasApi) return (catalog = local);
  try {
    const [list, badges] = await Promise.all([apiCall('/surprises'), apiCall('/badges')]);
    const byPlace = {};
    for (const s of list) (byPlace[s.place] ||= []).push(s);
    catalog = list.length ? { byPlace, total: list.length, badges: badges.length ? badges : BADGE_DEFS } : local;
  } catch (e) {
    console.warn('돌발 상황·배지를 서버에서 못 받아 앱 내장 데이터를 써요.', e);
    catalog = local;
  }
  return catalog;
}
const count = (byPlace) => Object.values(byPlace).reduce((a, l) => a + l.length, 0);

// 진행도 (서버 없으면 null)
export const fetchProgress = () => (hasApi ? apiCall('/progress') : Promise.resolve(null));
export const postSurprise = (data) => (hasApi ? apiCall('/progress/surprise', { method: 'POST', body: JSON.stringify(data) }) : Promise.resolve());
export const postRun = (data) => (hasApi ? apiCall('/progress/run', { method: 'POST', body: JSON.stringify(data) }) : Promise.resolve());
export const fetchResume = () => (hasApi ? apiCall('/progress/resume') : Promise.resolve(undefined));
export const postResume = (data) => (hasApi ? apiCall('/progress/resume', { method: 'POST', body: JSON.stringify(data) }) : Promise.resolve());
export const postBadges = (ids) => (hasApi && ids.length ? apiCall('/progress/badges', { method: 'POST', body: JSON.stringify({ ids }) }) : Promise.resolve());
