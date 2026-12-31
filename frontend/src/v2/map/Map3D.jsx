// 입체 지도 + 눌러 볼 수 있는 이름표 (DESIGN.md 4절)
// pins: [{ id, text, badge?, tone?: 'on' | 'done' | 'bad', at?: {x, y, below} }]  ids: 길이 지나는 자리 순서  focus: 다가갈 자리 id
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { mapOf } from './places.js';
import { isReducedMotion } from '../../settings.js';

const FLAT = import.meta.glob('../../assets/maps/*.webp', { import: 'default' });
const W = 390; const FLAT_H = 430;
const ease = (t) => 1 - (1 - t) ** 3;

export default function Map3D({ mapId, variant = 'a', ids, pins, focus = null, height = 430, onPick, label }) {
  const canvas = useRef(null); const layer = useRef(null); const flatBox = useRef(null);
  const kit = useRef(null); const pose = useRef(null); const raf = useRef(0); const turn = useRef(0); const spots = useRef(null);
  const [state, setState] = useState('loading'); // loading | 3d | flat
  const [flat, setFlat] = useState('');
  const map = mapOf(mapId);
  const live = useRef({}); live.current = { pins, focus };

  // 이름표 위치: 겹치면 위로 밀고 선으로 이어요
  // 끌거나 다가가는 동안에는 고른 자리를 그대로 써서 이름표가 튀지 않아요
  const layout = (fresh) => {
    const k = kit.current; if (!k || !layer.current) return;
    let sc = 1; let ox = 0; let oy = 0;
    if (!k.three) { // 그림 지도: 390x430 그림 한 장을 줄이거나 키워요
      const f = live.current.focus;
      sc = Math.min(1, height / FLAT_H) * (f ? 1.9 : 1);
      const [fx, fy] = f ? k.poser.screen(map.at[f]) : [W / 2, FLAT_H / 2];
      ox = W / 2 - fx * sc; oy = height / 2 - fy * sc;
      if (flatBox.current) flatBox.current.style.transform = `translate(${ox}px, ${oy}px) scale(${sc})`;
    }
    const all = [...layer.current.children].map((el) => {
      const p = live.current.pins.find((q) => q.id === el.dataset.id)?.at || map.at[el.dataset.id]; const [x, y] = k.poser.screen(p);
      const w = el.firstChild.offsetWidth;
      return { el, w, x: x * sc + ox, y: y * sc + oy, dir: p.below ? 1 : -1 };
    });
    if (fresh || !spots.current || all.some((p) => !spots.current[p.el.dataset.id])) {
      // 이름표 자리 고르기: 가깝고, 서로 겹치지 않고, 다른 점을 가리지 않는 곳
      const done = []; const next = {};
      for (const p of [...all].sort((m, n) => n.dir - m.dir || n.y - m.y)) {
        let best = null; const room = Math.max(0, p.w / 2 - 14);
        for (const dir of [p.dir, -p.dir]) for (const gap of [12, 22, 34, 48, 66, 88]) for (const sx of [0, -0.5, 0.5, -1, 1]) {
          const cx = Math.max(p.w / 2 + 6, Math.min(W - p.w / 2 - 6, p.x + sx * room)); const top = dir > 0 ? p.y + gap : p.y - gap - 34;
          const hides = all.filter((o) => o !== p && Math.abs(o.x - cx) < p.w / 2 + 6 && o.y > top - 6 && o.y < top + 40).length;
          const cost = gap + Math.abs(sx) * 9 + (dir === p.dir ? 0 : 16) + hides * 40 + (top < 0 || top + 34 > height ? 200 : 0)
            + (done.some((d) => Math.abs(d.cx - cx) < (d.w + p.w) / 2 + 3 && Math.abs(d.top - top) < 37) ? 1000 : 0);
          if (!best || cost < best.cost) best = { cost, dir, gap, cx, top, w: p.w, dx: cx - p.x };
        }
        done.push(best); next[p.el.dataset.id] = best;
      }
      spots.current = next;
    }
    for (const { el, w, x, y } of all) {
      const { dir, gap, dx } = spots.current[el.dataset.id];
      const bx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x + dx));
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.visibility = x < -20 || x > W + 20 || y < 0 || y > height + 20 ? 'hidden' : 'visible';
      el.firstChild.style.transform = `translate(calc(-50% + ${bx - x}px), ${dir * (gap + 17)}px) translateY(-50%)`;
      Object.assign(el.lastChild.style, { height: `${gap}px`, top: dir > 0 ? '0' : 'auto', bottom: dir > 0 ? 'auto' : '0' });
      el.classList.toggle('below', dir > 0);
    }
  };
  const paint = (fresh) => { const k = kit.current; if (!k) return; const a = k.three ? turn.current : 0;
    k.poser.place({ ...pose.current, turn: a, dist: pose.current.dist * (1 + Math.abs(a) * 0.45) }); // 돌리면 모서리가 잘리지 않게 조금 물러나요
    k.three?.draw(k.poser.cam); layout(fresh); };

  useEffect(() => {
    let gone = false;
    import('./scene.js').then(({ poser, start }) => {
      if (gone) return;
      let three = null;
      try { three = start(canvas.current, mapId, ids, W, height); } catch { /* WebGL을 못 쓰는 기기 */ }
      const p = poser(W, three ? height : FLAT_H);
      kit.current = { poser: p, three };
      const f = live.current.focus;
      pose.current = f && three ? p.near(map.at[f]) : { ...p.whole };
      setState(three ? '3d' : 'flat');
      if (!three) (FLAT[`../../assets/maps/${mapId}-${variant}.webp`] || FLAT[`../../assets/maps/${mapId}-a.webp`])?.().then((u) => !gone && setFlat(u));
      paint(true);
      document.fonts?.ready.then(() => !gone && layout(true));
    }).catch(() => !gone && setState('error'));
    const lost = (e) => { e.preventDefault(); };
    const c = canvas.current; c.addEventListener('webglcontextlost', lost);
    return () => { gone = true; cancelAnimationFrame(raf.current); c.removeEventListener('webglcontextlost', lost); kit.current?.three?.stop(); kit.current = null; };
  }, [mapId, variant, height]);

  // 자리로 다가가기 · 전체로 돌아가기
  useLayoutEffect(() => {
    const k = kit.current; if (!k) return undefined;
    const to = focus && k.three ? k.poser.near(map.at[focus]) : { ...k.poser.whole };
    const from = { ...pose.current }; const t0 = performance.now(); const ms = isReducedMotion() || !k.three ? 0 : 600;
    cancelAnimationFrame(raf.current);
    const step = (now) => {
      const t = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1; const e = ease(t);
      for (const key of ['x', 'y', 'z', 'dist']) pose.current[key] = from[key] + (to[key] - from[key]) * e;
      paint(t === 1); if (t < 1) raf.current = requestAnimationFrame(step);
    };
    if (ms) raf.current = requestAnimationFrame(step); else step(t0);
    return undefined;
  }, [focus]);
  useLayoutEffect(() => { layout(true); }, [state, pins.map((p) => p.id + p.text + p.badge).join()]);

  // 좌우로 끌어 돌려 보기
  const drag = useRef(null);
  const down = (e) => { if (state === '3d') drag.current = { x: e.clientX, turn: turn.current, id: e.pointerId }; };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    if (!d.on) { if (Math.abs(e.clientX - d.x) < 6) return; d.on = true; e.currentTarget.setPointerCapture(d.id); }
    turn.current = Math.max(-0.35, Math.min(0.35, d.turn - (e.clientX - d.x) * 0.004));
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => paint());
  };
  const up = () => { drag.current = null; };

  return (
    <div className="map3d" role="group" aria-label={label} style={{ height }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={canvas} style={{ width: W, height, opacity: state === '3d' ? 1 : 0 }} aria-hidden="true" />
      {state === 'flat' && <div ref={flatBox} className="map3d-flat">{flat && <img src={flat} alt="" width={W} height={FLAT_H} />}</div>}
      {state === 'loading' && <p className="sub map3d-msg">지도를 펼치고 있어요</p>}
      {state === 'error' && <p className="sub map3d-msg">지도를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.</p>}
      <div ref={layer} style={{ opacity: state === '3d' || state === 'flat' ? 1 : 0 }}>
        {pins.map((p) => (
          <div key={p.id} data-id={p.id} className={`pin ${p.tone || ''}`}>
            {onPick ? <button type="button" aria-label={p.tone === 'done' ? `${p.text}, 지나온 곳` : p.badge ? `${p.badge}번, ${p.text}` : p.text} aria-pressed={p.tone === 'on'} onClick={() => onPick(p.id)}>{p.badge && <i>{p.badge}</i>}{p.text}</button> : <span className="chip">{p.badge && <i>{p.badge}</i>}{p.text}</span>}
            <u />
          </div>
        ))}
      </div>
    </div>
  );
}
