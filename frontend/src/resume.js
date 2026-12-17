// "이어서 하기": 절차 배우기를 어디까지 봤는지 DB(user_resume)에 저장해요.
// 화면이 바로 바뀌도록 이 기기에도 같이 두고, 장소 목록을 열 때 DB 값으로 맞춰요.
import { fetchResume, postResume } from './api/game.js';

const KEY = 'cheotgeoleum.resume';
const valid = (r) => (r && r.place && r.step > 1 && r.step < r.total ? r : null);
const writeLocal = (r) => { try { r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY); } catch { /* */ } };
const warn = (e) => console.warn('이어서 하기 저장 실패', e);

export function getResume() {
  try { return valid(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
}

// 서버(로그인했으면 계정) 기준으로 다시 불러와요. 서버가 없으면 이 기기 값.
export async function loadResume() {
  try {
    const r = await fetchResume();
    if (r === undefined) return getResume(); // 서버 없음
    writeLocal(valid(r));
    return valid(r);
  } catch (e) {
    warn(e);
    return getResume();
  }
}

// step: 지금 보고 있는 단계(1부터), total: 전체 단계 수. 마지막 단계면 다 본 것으로 지워요.
export function saveResume(place, step, total) {
  if (step >= total) {
    const r = getResume();
    if (!r || r.place === place) writeLocal(null);
    postResume({ place, step, total }).catch(warn);
    return;
  }
  if (step <= 1) return; // 첫 단계만 본 건 이어서 할 게 없어요
  writeLocal({ place, step, total, at: new Date().toISOString() });
  postResume({ place, step, total }).catch(warn);
}

export function clearResume() {
  writeLocal(null);
  postResume({ clear: true }).catch(warn);
}
