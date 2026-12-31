// 방문 상태와 날짜 글자
import { dday, todayKst } from './nearby.js';
import { guideFor } from './data/variants.js';

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
export const dateText = (d) => {
  if (!d) return '날짜 미정';
  const [y, m, day] = d.split('-').map(Number);
  const year = String(y) === todayKst().slice(0, 4) || dday(d) < 180 ? '' : `${y}년 `;
  return `${year}${m}월 ${day}일 ${DAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()]}요일`;
};
export const stateOf = (v) => {
  if (v.result) return 'done';
  if (!v.date) return 'someday';
  const n = dday(v.date);
  return n < 0 ? 'after' : n === 0 ? 'today' : 'before';
};
// 따라가기 진행을 저장하는 때: 당일, 지난 뒤, 날짜 없이 이미 시작한 방문
export const isLive = (v) => ['today', 'after'].includes(stateOf(v)) || (stateOf(v) === 'someday' && v.go.step > 1);
export const whenText = (d) => { const n = dday(d); return n === 0 ? '오늘' : n === 1 ? '내일' : `${n}일 뒤`; };

// 가까운 날부터, 날짜가 없으면 맨 뒤
export const openVisits = (visits) => visits.filter((v) => !v.result)
  .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.createdAt.localeCompare(b.createdAt));

export function packOf(v, variant = v.variant) {
  const g = guideFor(v.place, variant);
  const all = [...g.docs.map((it, i) => ({ ...it, key: `d${i}` })), ...g.items.map((it, i) => ({ ...it, key: `i${i}` }))];
  const on = v.checked[variant] || [];
  return { all, left: all.filter((x) => !on.includes(x.key)), tip: g.tip };
}
export const stepCount = (v) => guideFor(v.place, v.variant).steps.length;
