import { useRef, useState } from 'react';
import { TaskFrame, localPoint, bigBtn } from './common.jsx';

// 투표용지에 직접 기표하고 접기
const W = 300, HEAD = 46, ROW = 70, R = 14;
const BOX = { x0: 216, x1: 292 }; // 기표란
const CANDS = [
  ['1', '가람당', '김가람'],
  ['2', '나래당', '이나래'],
  ['3', '다온당', '박다온'],
  ['4', '무소속', '최라온'],
];
const H = HEAD + ROW * CANDS.length + 16;

const Mark = ({ x, y }) => (
  <svg aria-hidden="true" width={R * 2} height={R * 2} viewBox="-14 -14 28 28" style={{ position: 'absolute', left: x - R, top: y - R, pointerEvents: 'none' }}>
    <circle r="12" fill="none" stroke="#D2302A" strokeWidth="2.6" />
    <path d="M-1 -8 V8 M-1 -1 L5 3" stroke="#D2302A" strokeWidth="2.6" fill="none" strokeLinecap="round" />
  </svg>
);

export default function StampTask({ cfg, onDone, onQuit }) {
  const ref = useRef();
  const [stamps, setStamps] = useState([]);
  const [phase, setPhase] = useState('stamp');
  const [photo, setPhoto] = useState(false);
  const [msg, setMsg] = useState(null);

  const stamp = (e) => {
    if (phase !== 'stamp') return;
    const p = localPoint(e, ref.current);
    setStamps((s) => [...s, p]);
    setMsg({ ok: true, text: '쾅! 도장을 찍었어요.' });
  };

  const finish = (inward) => {
    const notes = [];
    let invalid = null;
    const rowsOf = (s) => {
      if (s.y - R < HEAD || s.y + R > HEAD + ROW * CANDS.length) return null;
      return CANDS.map((_, r) => r).filter((r) => s.y + R > HEAD + r * ROW + 2 && s.y - R < HEAD + (r + 1) * ROW - 2);
    };
    const rows = new Set();
    let outBox = false;
    for (const s of stamps) {
      const rs = rowsOf(s);
      if (!rs || rs.length === 0) { invalid = '후보 칸 밖에 찍혀서 누구를 뽑았는지 알 수 없어요 (무효).'; break; }
      if (rs.length > 1) { invalid = '두 후보 칸의 경계선에 걸쳐 찍혀서 무효가 될 수 있어요.'; break; }
      rows.add(rs[0]);
      if (s.x - R < BOX.x0 || s.x + R > BOX.x1) outBox = true;
    }
    if (!invalid && rows.size > 1) invalid = '두 명 이상에게 찍으면 무효표예요.';
    const miss = [];
    if (invalid) miss.push(invalid);
    if (!invalid && outBox) miss.push('기표란 밖에 찍었어요. 한 후보 칸 안이면 유효하지만 기표란 안에 찍는 게 안전해요.');
    if (!invalid && stamps.length > rows.size) notes.push('한 후보 칸에 여러 번 찍어도 유효하지만 한 번이면 충분해요.');
    if (!inward) miss.push('찍은 면이 밖으로 보이게 접었어요. 안쪽으로 접어야 비밀이 지켜져요.');
    if (photo) miss.push('기표소 안에서 투표지를 촬영하면 법으로 처벌받아요.');

    let p = miss.length === 0 ? 10 : miss.length === 1 ? 5 : 0;
    if (invalid || photo) p = -10;
    const who = !invalid && rows.size === 1 ? `${CANDS[[...rows][0]][2]} 후보에게 유효한 한 표! ` : '';
    onDone({
      p,
      f: (miss.length ? miss.join(' ') + ' ' : '완벽한 기표예요! ') + who + notes.join(' ') + ' 접을 때 인주가 다른 칸에 묻어도 무효가 아니에요.',
      summary: miss.length ? miss.join(' / ') : '실수 없음',
      best: cfg.best,
    });
  };

  return (
    <TaskFrame cfg={cfg} msg={msg} missCount={photo ? 1 : 0} onQuit={onQuit}
      footer={phase === 'stamp' ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => { setPhoto(true); setMsg({ ok: false, text: '찰칵! …기표소 안에서 투표지 촬영은 금지예요.' }); }}
            style={{ ...bigBtn('#FFFFFF', '#2B2118'), border: '1px solid #D9C9AE', flex: '0 0 120px' }}>인증샷 찍기</button>
          <button type="button" disabled={!stamps.length} onClick={() => { setPhase('fold'); setMsg(null); }} style={{ ...bigBtn(), opacity: stamps.length ? 1 : 0.4 }}>다 찍었어요</button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => finish(true)} style={{ ...bigBtn('#2F6BFF'), fontSize: 13 }}>찍은 면이 안으로<br />가게 접기</button>
          <button type="button" onClick={() => finish(false)} style={{ ...bigBtn('#FFFFFF', '#2B2118'), border: '1px solid #D9C9AE', fontSize: 13 }}>찍은 면이 밖으로<br />보이게 접기</button>
        </div>
      )}>
      <div ref={ref} onPointerDown={stamp} style={{ position: 'relative', width: W, height: H, background: '#FFFFFF', border: '2px solid #2B2118', borderRadius: 4, cursor: phase === 'stamp' ? 'crosshair' : 'default', touchAction: 'none', flexShrink: 0, filter: phase === 'fold' ? 'brightness(0.92)' : 'none' }}>
        <div style={{ height: HEAD, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '2px solid #2B2118', fontSize: 15, fontWeight: 800, letterSpacing: '0.1em' }}>○○선거 투표용지</div>
        {CANDS.map((c, r) => (
          <div key={r} style={{ position: 'absolute', left: 0, top: HEAD + r * ROW, width: W - 4, height: ROW, borderBottom: '1px solid #2B2118', display: 'flex', alignItems: 'center' }}>
            <span style={{ width: 44, textAlign: 'center', fontSize: 24, fontWeight: 800 }}>{c[0]}</span>
            <span style={{ width: 70, fontSize: 13, fontWeight: 700 }}>{c[1]}</span>
            <span style={{ width: 94, fontSize: 16, fontWeight: 800, letterSpacing: '0.15em' }}>{c[2]}</span>
            <span style={{ position: 'absolute', left: BOX.x0, top: 6, width: BOX.x1 - BOX.x0, height: ROW - 12, border: '1.5px solid #2B2118', borderRadius: 2 }} />
          </div>
        ))}
        {stamps.map((s, k) => <Mark key={k} x={s.x} y={s.y} />)}
      </div>
      <div style={{ marginTop: 6, fontSize: 11, color: '#7A6650' }}>오른쪽 네모가 기표란이에요. 용지를 눌러 도장을 찍으세요.</div>
    </TaskFrame>
  );
}
