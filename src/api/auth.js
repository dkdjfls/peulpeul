// 로그인 (선택): 카카오 · 구글 계정 연동. 서버(VITE_API_URL)가 있을 때만 쓸 수 있어요.
import { useSyncExternalStore } from 'react';
import { apiCall, getUserId, hasApi } from './records.js';

const API = import.meta.env.VITE_API_URL;
let state = { ready: !hasApi, user: null, providers: { kakao: false, google: false, dev: false } };
const subs = new Set();
const set = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };

export const authAvailable = hasApi;
export const getAuth = () => state;
export const useAuth = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getAuth);

let loading = null;
export function loadAuth() {
  if (!hasApi) return Promise.resolve(state);
  loading ||= Promise.all([apiCall('/auth/me'), apiCall('/auth/providers')])
    .then(([me, providers]) => set({ ready: true, user: me.user, providers }))
    .catch((e) => { console.warn('로그인 정보를 못 불러왔어요', e); set({ ready: true }); })
    .then(() => state);
  return loading;
}
export const refreshAuth = () => { loading = null; return loadAuth(); };

// 카카오/구글 로그인 페이지로 이동 → 끝나면 returnTo 로 돌아와요
export function startLogin(provider, returnTo) {
  const back = returnTo || window.location.pathname + window.location.search;
  window.location.href = `${API}/auth/${provider}/start?${new URLSearchParams({ return: back, guest: getUserId() })}`;
}

export async function saveNickname(nickname) {
  const r = await apiCall('/auth/nickname', { method: 'POST', body: JSON.stringify({ nickname }) });
  set({ user: r.user });
  return r.user;
}

export async function checkNickname(nickname) {
  return apiCall(`/auth/nickname-check?${new URLSearchParams({ nickname })}`);
}

export async function logout() {
  await apiCall('/auth/logout', { method: 'POST' });
  set({ user: null });
  try { localStorage.removeItem('cheotgeoleum.progress'); localStorage.removeItem('cheotgeoleum.resume'); } catch { /* */ }
}

export const NICK_RULE = /^[가-힣a-zA-Z0-9_]{2,12}$/;

// 로그인 창 열기 (어디서든): openLogin('커뮤니티에 글을 쓰려면')
const sheetSubs = new Set();
let sheet = null;
export const useLoginSheet = () => useSyncExternalStore((f) => { sheetSubs.add(f); return () => sheetSubs.delete(f); }, () => sheet);
export const openLogin = (reason) => { sheet = { reason: reason || '' }; sheetSubs.forEach((f) => f()); };
export const closeLogin = () => { sheet = null; sheetSubs.forEach((f) => f()); };

// 로그인이 필요한 행동 앞에: 서버가 있고 로그인 안 했으면 창을 띄우고 false
export function requireLogin(reason) {
  if (!hasApi) return true;
  if (state.user?.nickname) return true;
  if (state.user && !state.user.nickname) { openNickname(); return false; }
  openLogin(reason);
  return false;
}

const nickSubs = new Set();
let nickOpen = false;
export const useNicknameSheet = () => useSyncExternalStore((f) => { nickSubs.add(f); return () => nickSubs.delete(f); }, () => nickOpen);
export const openNickname = () => { nickOpen = true; nickSubs.forEach((f) => f()); };
export const closeNickname = () => { nickOpen = false; nickSubs.forEach((f) => f()); };
