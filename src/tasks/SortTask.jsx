import { useState } from 'react';
import { TaskFrame, makeResult, bigBtn } from './common.jsx';

// 나누기 체험: 물건을 눌러 고른 뒤 넣을 곳을 누르기 (공항 짐 싸기)
export default function SortTask({ cfg, onDone, onQuit }) {
  const [place, setPlace] = useState({}); // itemId -> binId
  const [pick, setPick] = useState(null);
  const [msg, setMsg] = useState(null);
  const [over, setOver] = useState(false);
  const pool = cfg.items.filter((it) => !place[it.id]);

  const drop = (bin) => {
    if (!pick || over) return;
    setPlace((p) => ({ ...p, [pick]: bin }));
    setPick(null);
    setMsg(null);
  };

  const submit = () => {
    const m = cfg.items.filter((it) => !it.ok.includes(place[it.id])).map((it) => it.why);
    setOver(true);
    setMsg(m.length ? { ok: false, text: m[0] } : { ok: true, text: '짐을 완벽하게 쌌어요!' });
    setTimeout(() => onDone(makeResult(m, cfg)), 1400);
  };

  const chip = (it, inBin) => {
    const wrong = over && !it.ok.includes(place[it.id]);
    return (
      <button key={it.id} type="button" disabled={over} onClick={() => setPick(pick === it.id ? null : it.id)}
        style={{ minHeight: inBin ? 30 : 40, padding: '4px 10px', borderRadius: 10, border: `2px solid ${pick === it.id ? '#2F6BFF' : wrong ? '#B23A2E' : '#D9C9AE'}`, background: pick === it.id ? '#E8EEFC' : wrong ? '#FBEAE7' : '#FFFFFF', fontSize: inBin ? 11 : 13, fontWeight: 700, color: '#2B2118' }}>
        {it.l}
      </button>
    );
  };

  return (
    <TaskFrame cfg={cfg} msg={msg || (pick ? { ok: true, text: '어디에 넣을까요? 아래 칸을 누르세요.' } : null)} missCount={0} onQuit={onQuit}
      footer={<button type="button" disabled={over || pool.length > 0} onClick={submit} style={{ ...bigBtn(), opacity: pool.length ? 0.4 : 1 }}>{cfg.submit || '다 넣었어요'}</button>}>
      <div style={{ width: '100%', minHeight: 96, display: 'flex', flexWrap: 'wrap', gap: 8, alignContent: 'flex-start' }}>
        {pool.map((it) => chip(it, false))}
        {pool.length === 0 && <span style={{ fontSize: 13, color: '#7A6650' }}>모두 넣었어요. 잘못 넣은 건 눌러서 다시 옮길 수 있어요.</span>}
      </div>
      <div style={{ width: '100%', marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {cfg.bins.map((b) => (
          <div key={b.id} role="button" tabIndex={0} onClick={() => drop(b.id)} onKeyDown={(e) => e.key === 'Enter' && drop(b.id)}
            style={{ minHeight: 84, padding: 10, borderRadius: 14, border: `2px dashed ${pick ? '#2F6BFF' : '#C9B48E'}`, background: b.bg, cursor: pick ? 'pointer' : 'default' }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#2B2118' }}>{b.l}</div>
            <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {cfg.items.filter((it) => place[it.id] === b.id).map((it) => chip(it, true))}
            </div>
          </div>
        ))}
      </div>
    </TaskFrame>
  );
}
