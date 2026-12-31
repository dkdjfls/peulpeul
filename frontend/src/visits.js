// 방문 상태와 날짜 글자
import { dday, todayKst } from './nearby.js';
import { guideFor } from './data/variants.js';
import { purposeOf } from './data/visitPlaces.js';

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

// 목록 카드의 두 줄 안내 (시안 02-05)
const SHORT = { '부의금과 흰 봉투': '부의금', '고인·상주 이름과 장례식장 정보': '빈소 정보', '비자 또는 전자여행허가': '비자', '보조배터리는 기내 가방에': '보조배터리', '100ml 이하 액체 + 투명 지퍼백': '지퍼백', '해외 결제 카드 또는 현지 통화': '결제 카드', '충전기와 멀티 어댑터': '충전기',
  '진료의뢰서나 이전 진료 기록': '진료 기록', '먹고 있는 약 또는 약 봉투': '먹는 약', '출석요구서(소환장) 또는 사건번호': '사건번호', '필기구와 메모': '필기구', '여유 있는 도착 시간': '도착 시간', '사진이 있는 신분증': '신분증', '내 투표소 위치 확인': '투표소 위치', '후보자 정보 미리 보기': '후보자 정보', '교통안전교육 이수': '교통안전교육', '평소 쓰는 안경이나 렌즈': '안경' };
const GOAL = { 'er-a': '급할 때', 'er-b': '급할 때', 'court-b': '법원 출석', 'license-a': '면허시험', 'license-b': '면허 갱신' };
const short = (label) => SHORT[label] || label.replace(/\s*\(.*\)/, '');
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
export function todoText(v) {
  const st = stateOf(v);
  if (st === 'after') return '잘 다녀오셨어요?\n어땠는지 알려 주세요';
  const { all, left } = packOf(v);
  const fresh = left.length === all.length;
  if (st === 'before' && dday(v.date) === 1) return left.length ? `아직 ${left.length}가지 남았어요\n오늘 챙겨 두세요` : '다 챙겼어요\n내일 같이 가요';
  if (fresh && !v.stepsSeen) return v.date ? '순서부터\n천천히 볼까요?' : `${josa(GOAL[`${v.place}-${v.variant}`] || purposeOf(v.place, v.variant).name, '을', '를')}\n준비해요`;
  if (!left.length) return v.stepsSeen ? '미리\n연습해 볼까요?' : '순서부터\n천천히 볼까요?';
  const [a, b] = left.map((x) => short(x.label));
  const names = left.length === 1 ? josa(a, '을', '를') : left.length === 2 ? `${josa(a, '과', '와')} ${josa(b, '을', '를')}` : `${a} 외 ${left.length - 1}가지를`;
  return `${names}\n${fresh ? '챙겨요' : '마저 챙겨요'}`;
}
