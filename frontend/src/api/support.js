// 1:1 문의 · 정보 수정 요청. 서버가 있으면 DB(inquiries 테이블), 없으면 브라우저에 저장해요.
import { apiCall, hasApi } from './records.js';
import { NOTICES } from '../data/notices.js';

// 공지사항: 서버 DB, 없으면 앱에 들어 있는 공지
export async function listNotices() {
  const local = NOTICES.slice().sort((a, b) => (b.pinned - a.pinned) || (a.date < b.date ? 1 : -1));
  if (!hasApi) return local;
  try { return await apiCall('/notices'); } catch { return local; }
}

const KEY = 'cheotgeoleum.inquiries';
const readLocal = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};

export async function sendInquiry({ kind = 'inquiry', category, place, target, body, email }) {
  const data = { kind, category, place: place || null, target: target || null, body: String(body || '').trim(), email: String(email || '').trim() || null };
  if (hasApi) return apiCall('/inquiries', { method: 'POST', body: JSON.stringify(data) });
  if (data.body.length < 5) throw new Error('내용을 5글자 이상 적어 주세요.');
  const row = { ...data, id: Date.now(), status: 'received', answer: null, createdAt: new Date().toISOString() };
  try { localStorage.setItem(KEY, JSON.stringify([row, ...readLocal()].slice(0, 100))); } catch { /* */ }
  return row;
}

export async function listInquiries() {
  return hasApi ? apiCall('/inquiries') : readLocal();
}
