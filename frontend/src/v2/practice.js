// 다시 볼 것 · 돌발 카드에서 같이 쓰는 도우미
import { npcOf } from '../data/people.js';
import { TASKS } from '../data/tasks.js';
import { stepsOf } from '../data/steps.js';
import { placeOf } from '../data/visitPlaces.js';
import { SURPRISES } from '../data/surprises.js';

export const bare = (s) => s.replace(/^\((.*)\)$/, '$1');

// 다시 볼 것 한 개 → 화면에 보여줄 내용. key: 사람 id | 사람 id-task(손으로 해보기) | go-상황-단계(당일 따라가기)
export function retryInfo(r) {
  const place = placeOf(r.place);
  const go = /^go-([a-c])-(\d+)$/.exec(r.key);
  if (go) {
    const x = stepsOf(r.place, go[1])[go[2] - 1];
    if (!x) return null;
    const npc = go[1] === 'a' && x.at ? npcOf(r.place, x.at) : null;
    return { ...r, place, name: x.title, who: x.room, line: x.name, img: npc?.img || place.img, npc: npc?.id, from: '당일에 막힌 단계' };
  }
  const task = r.key.endsWith('-task');
  const npc = npcOf(r.place, task ? r.key.slice(0, -5) : r.key);
  if (!npc) return null;
  const cfg = task && TASKS[r.place]?.[npc.id];
  if (task && !cfg) return null;
  return { ...r, place, name: npc.m, who: npc.n, line: task ? cfg.title : bare(npc.l), img: npc.img, npc: npc.id, task };
}

export const ALL_CARDS = Object.entries(SURPRISES).flatMap(([place, list]) => list.map((c) => ({ ...c, place })));
export const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
