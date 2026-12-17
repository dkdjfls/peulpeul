// 사이트(백엔드)와 연결하는 지점입니다.
// VITE_API_URL이 있으면 서버 DB(Cloudflare D1 / 로컬 SQLite)를 쓰고, 없으면 브라우저 localStorage에 저장해요.
//   npm run build → frontend/vite.config.js 가 VITE_API_URL=/api 로 빌드
//
// 서버 API (backend/api/handler.js)
//   GET  /questions/:place   상황극 문제 { game, tasks }
//   POST /records            { place, placeName, score, maxScore, wrong: [...] }
//   GET  /records            내 기록 (wrong 포함)
//   GET  /wrong              내 오답 노트
// 로그인 없이 브라우저마다 익명 ID(X-User-Id)를 만들어 내 기록만 보여줘요.

import { GAME_PLACES } from '../data/gamePlaces.js';
import { TASKS } from '../data/tasks.js';

const API = import.meta.env.VITE_API_URL;
const KEY = 'cheotgeoleum.records';
const UID = 'cheotgeoleum.uid';

let memUid;
const userId = () => {
  try {
    let id = localStorage.getItem(UID);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(UID, id); }
    return id;
  } catch {
    return (memUid ||= crypto.randomUUID());
  }
};

export const hasApi = !!API;
export const getUserId = () => userId();

const call = async (path, opts = {}) => {
  const res = await fetch(`${API}${path}`, {
    credentials: 'include', // 로그인 쿠키
    ...opts,
    headers: { 'Content-Type': 'application/json', 'X-User-Id': userId(), ...(opts.headers || {}) },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || `서버 요청 실패 (${res.status})`);
    err.status = res.status;
    err.needLogin = !!data.login;
    err.needNickname = !!data.nickname;
    throw err;
  }
  return res.json();
};
export const apiCall = call;

const readLocal = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};

export async function saveRecord(record) {
  if (API) return call('/records', { method: 'POST', body: JSON.stringify(record) });
  const data = { ...record, at: new Date().toISOString() };
  try { localStorage.setItem(KEY, JSON.stringify([data, ...readLocal()].slice(0, 100))); } catch { /* 저장이 막힌 브라우저 */ }
  return data;
}

export async function getRecords() {
  return API ? call('/records') : readLocal();
}

// 오답 노트: [{ place, placeName, who, mission, line, choice, feedback, best, at }]
export async function getWrongNotes() {
  if (API) return call('/wrong');
  return readLocal().flatMap((r) => (r.wrong || []).map((w) => ({ ...w, place: r.place, placeName: r.placeName, at: r.at })));
}

// 상황극 문제: 서버 DB에서 받아오고, 실패하면 앱에 들어있는 문제를 써요.
export const localQuestions = (place) => (GAME_PLACES[place] ? { game: GAME_PLACES[place], tasks: TASKS[place] || {} } : null);

export async function getQuestions(place) {
  if (!API) return localQuestions(place);
  try {
    const q = await call(`/questions/${encodeURIComponent(place)}`);
    return { game: q.game, tasks: q.tasks || {} };
  } catch (e) {
    console.warn('문제를 서버에서 못 받아 앱 내장 문제를 써요.', e);
    return localQuestions(place);
  }
}
