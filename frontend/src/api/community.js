// 커뮤니티 연결 지점: VITE_API_URL이 있으면 서버 DB(backend/api/community.js), 없으면 브라우저 localStorage에 저장해요.
import { SEED_POSTS, placeOf } from '../data/community.js';
import { storyToSurprise } from '../data/surprises.js';
import { apiCall, getRecords, hasApi } from './records.js';

// ---------- 닉네임 (로그인 없이 브라우저마다) ----------
const NICK = 'cheotgeoleum.nick';
const A = ['처음온', '떨리는', '씩씩한', '꼼꼼한', '궁금한', '차분한', '설레는', '용감한'];
const N = ['여행자', '수험생', '조문객', '유권자', '보호자', '방청객', '새내기', '탐험가'];
let memNick;
export function getNickname() {
  try {
    let n = localStorage.getItem(NICK);
    if (!n) { n = A[Math.floor(Math.random() * A.length)] + N[Math.floor(Math.random() * N.length)]; localStorage.setItem(NICK, n); }
    return n;
  } catch {
    return (memNick ||= A[0] + N[0]);
  }
}
export function setNickname(n) {
  const v = String(n || '').trim().slice(0, 20);
  if (!v) return getNickname();
  try { localStorage.setItem(NICK, v); } catch { memNick = v; }
  return v;
}

// 이 장소 상황극을 끝낸 적이 있으면 "장례식장 테스트 완료" 배지를 달아요.
export async function badgeFor(place) {
  try {
    const recs = await getRecords();
    return recs.some((r) => r.place === place) ? `${placeOf(place).name} 테스트 완료` : null;
  } catch { return null; }
}

// ---------- 서버 없을 때: localStorage ----------
const KEY = 'cheotgeoleum.community';
const ME = 'me';
let mem;
const load = () => {
  if (mem) return mem;
  try { mem = JSON.parse(localStorage.getItem(KEY)); } catch { /* */ }
  if (!mem) {
    const now = Date.now();
    const iso = (h) => new Date(now - h * 3600e3).toISOString();
    mem = { posts: [], comments: [], helpful: {}, votes: {}, reported: {}, nextPost: 1000, nextComment: 1000 };
    for (const p of SEED_POSTS) {
      mem.posts.push({ id: p.id, user: 'seed', nickname: p.nickname, place: p.place, category: p.category, title: p.title, body: p.body, badge: p.badge || null,
        poll: p.poll || null, helpful: p.helpful || 0, solved: !!p.solved, createdAt: iso(p.hours) });
      for (const c of p.comments || []) mem.comments.push({ id: c.id, postId: p.id, user: 'seed', nickname: c.nickname, body: c.body, adopted: !!c.adopted, createdAt: iso(c.hours) });
    }
  }
  return mem;
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* */ } };
const pollView = (p) => {
  if (!p.poll) return null;
  const counts = p.poll.options.map((_, i) => (p.poll.base?.[i] || 0) + (mem.votes[p.id] === i ? 1 : 0));
  return { options: p.poll.options, counts, total: counts.reduce((a, b) => a + b, 0), myVote: mem.votes[p.id] ?? null };
};
const listView = (p) => ({ id: p.id, place: p.place, category: p.category, title: p.title, body: p.body, nickname: p.nickname, badge: p.badge,
  helpful: p.helpful, solved: p.solved, createdAt: p.createdAt, mine: p.user === ME, comments: mem.comments.filter((c) => c.postId === p.id).length });
const find = (id) => {
  const p = load().posts.find((x) => x.id === Number(id) && !mem.reported[x.id]);
  if (!p) throw new Error('없는 글이에요.');
  return p;
};

// ---------- 공개 함수 ----------
export async function listPosts({ place, category, q, mine } = {}) {
  if (hasApi) {
    const sp = new URLSearchParams();
    if (place && place !== 'all') sp.set('place', place);
    if (category && category !== 'all') sp.set('category', category);
    if (q) sp.set('q', q);
    if (mine) sp.set('mine', '1');
    return apiCall(`/posts?${sp}`);
  }
  const s = (q || '').trim();
  return load().posts
    .filter((p) => !mem.reported[p.id])
    .filter((p) => !place || place === 'all' || p.place === place)
    .filter((p) => !category || category === 'all' || p.category === category)
    .filter((p) => !s || p.title.includes(s) || p.body.includes(s))
    .filter((p) => !mine || p.user === ME)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map(listView);
}

export async function getPost(id) {
  if (hasApi) return apiCall(`/posts/${id}`);
  const p = find(id);
  return { ...listView(p), myHelpful: !!mem.helpful[p.id], reported: false, poll: pollView(p),
    comments: mem.comments.filter((c) => c.postId === p.id).map((c) => ({ id: c.id, nickname: c.nickname, body: c.body, adopted: c.adopted, createdAt: c.createdAt, mine: c.user === ME })) };
}

export async function createPost({ place, category, title, body, poll }) {
  const data = { nickname: getNickname(), place, category, title, body, badge: await badgeFor(place), poll: poll || null };
  if (hasApi) return apiCall('/posts', { method: 'POST', body: JSON.stringify(data) });
  load();
  const id = mem.nextPost++;
  mem.posts.push({ id, user: ME, nickname: data.nickname, place, category, title: title.trim(), body: body.trim(), badge: data.badge,
    poll: poll ? { options: poll, base: poll.map(() => 0) } : null, helpful: 0, solved: false, createdAt: new Date().toISOString() });
  save();
  return { id };
}

export async function toggleHelpful(id) {
  if (hasApi) return apiCall(`/posts/${id}/helpful`, { method: 'POST' });
  const p = find(id);
  const on = !mem.helpful[p.id];
  mem.helpful[p.id] = on;
  p.helpful = Math.max(0, p.helpful + (on ? 1 : -1));
  save();
  return { helpful: p.helpful, myHelpful: on };
}

export async function votePoll(id, option) {
  if (hasApi) return apiCall(`/posts/${id}/vote`, { method: 'POST', body: JSON.stringify({ option }) });
  const p = find(id);
  mem.votes[p.id] = option;
  save();
  return pollView(p);
}

export async function addComment(id, body) {
  const data = { nickname: getNickname(), body };
  if (hasApi) return apiCall(`/posts/${id}/comments`, { method: 'POST', body: JSON.stringify(data) });
  find(id);
  const c = { id: mem.nextComment++, postId: Number(id), user: ME, nickname: data.nickname, body: body.trim(), adopted: false, createdAt: new Date().toISOString() };
  mem.comments.push(c);
  save();
  return { id: c.id, nickname: c.nickname, body: c.body, adopted: false, createdAt: c.createdAt, mine: true };
}

export async function adoptComment(commentId) {
  if (hasApi) return apiCall(`/comments/${commentId}/adopt`, { method: 'POST' });
  const c = load().comments.find((x) => x.id === commentId);
  if (!c) throw new Error('없는 댓글이에요.');
  for (const x of mem.comments) if (x.postId === c.postId) x.adopted = x.id === commentId;
  find(c.postId).solved = true;
  save();
  return { adopted: commentId, solved: true };
}

export async function reportPost(id) {
  if (hasApi) return apiCall(`/posts/${id}/report`, { method: 'POST' });
  load().reported[Number(id)] = true;
  save();
  return { reported: true };
}

// "2일 전" 같은 시간 표시
export function ago(iso) {
  const t = new Date(iso).getTime();
  if (isNaN(t)) return '';
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return '방금 전';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}일 전`;
  const dt = new Date(t);
  return `${dt.getMonth() + 1}월 ${dt.getDate()}일`;
}

// 커뮤니티 "당황했던 순간" 인기 글(도움돼요 10+ · 투표 10표+)을 상황극 돌발 상황으로
export async function getStorySurprises(place) {
  try {
    const list = await listPosts({ place, category: 'oops' });
    const top = list.filter((p) => p.helpful >= 10).sort((a, b) => b.helpful - a.helpful).slice(0, 3);
    const posts = await Promise.all(top.map((p) => getPost(p.id).catch(() => null)));
    return posts.filter(Boolean).map((p) => storyToSurprise(p, place)).filter(Boolean);
  } catch {
    return [];
  }
}
