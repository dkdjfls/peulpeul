// 어디 · 언제 · 무엇 고르기
import { useState } from 'react';
import { Icon, IconButton, Sheet } from '../ui.jsx';
import { PLACES, PURPOSES } from '../../data/visitPlaces.js';
import { todayKst } from '../../nearby.js';

export const PlaceSheet = ({ value, onPick, onClose }) => (
  <Sheet title="어디에 가세요?" onClose={onClose}>
    <div className="pick">
      {PLACES.map((p) => <button key={p.id} type="button" aria-pressed={value === p.id} onClick={() => onPick(p.id)}><img src={p.img} alt="" />{p.name}</button>)}
    </div>
  </Sheet>
);

export function PurposeSheet({ place, value, onPick, onClose }) {
  const [v, setV] = useState(value);
  const { ask, list } = PURPOSES[place];
  return (
    <Sheet title={ask} sub="고른 방식에 맞춰 순서와 준비물이 바뀌어요." onClose={onClose}>
      {list.map((o) => (
        <button key={o.id} type="button" className="opt" aria-pressed={v === o.id} onClick={() => setV(o.id)}>
          <span><b>{o.name}</b><small>{o.note}</small></span><span className={`tick2 ${v === o.id ? 'on' : ''}`}><Icon n="check" size={16} /></span>
        </button>
      ))}
      <button type="button" className="cta" onClick={() => onPick(v)}>이대로 할게요</button>
    </Sheet>
  );
}

const pad = (n) => String(n).padStart(2, '0');
// value: 'YYYY-MM-DD' | null(아직 몰라요)
export function DateSheet({ title = '언제 가세요?', sub, value, action = '이 날로 할게요', onPick, onClose }) {
  const today = todayKst();
  const [d, setD] = useState(value && value >= today ? value : null);
  const [ym, setYm] = useState(() => (d || today).slice(0, 7).split('-').map(Number));
  const [y, m] = ym;
  const move = (k) => { const t = new Date(Date.UTC(y, m - 1 + k, 1)); setYm([t.getUTCFullYear(), t.getUTCMonth() + 1]); };
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return (
    <Sheet title={title} sub={sub} onClose={onClose}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <strong style={{ flex: 1, paddingLeft: 4 }} aria-live="polite">{y}년 {m}월</strong>
        <IconButton n="prev" label="이전 달" disabled={`${y}-${pad(m)}` <= today.slice(0, 7)} style={{ opacity: `${y}-${pad(m)}` <= today.slice(0, 7) ? 0.3 : 1 }} onClick={() => move(-1)} />
        <IconButton n="next" label="다음 달" onClick={() => move(1)} />
      </div>
      <div className="cal" style={{ minHeight: 312, alignContent: 'start' }}>
        {[...'일월화수목금토'].map((w) => <span key={w}>{w}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const id = `${y}-${pad(m)}-${pad(i + 1)}`;
          return <button key={id} type="button" className={id === today ? 'now' : ''} style={i ? undefined : { gridColumnStart: first + 1 }} disabled={id < today}
            aria-label={`${m}월 ${i + 1}일${id === today ? ' 오늘' : ''}`} aria-pressed={d === id} onClick={() => setD(id)}>{i + 1}</button>;
        })}
      </div>
      <div className="pair" style={{ marginTop: 12 }}>
        <button type="button" className="cta light" onClick={() => onPick(null)}>아직 몰라요</button>
        <button type="button" className="cta" disabled={!d} onClick={() => onPick(d)}>{action}</button>
      </div>
    </Sheet>
  );
}
