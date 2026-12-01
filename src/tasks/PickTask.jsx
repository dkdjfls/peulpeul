import { useState } from 'react';
import { TaskFrame, makeResult, bigBtn } from './common.jsx';

// 고르기 체험: 여러 개 고르기(multi) 또는 표에서 한 줄 찾기(single)
export default function PickTask({ cfg, onDone, onQuit }) {
  const [sel, setSel] = useState({});
  const [miss, setMiss] = useState([]);
  const [msg, setMsg] = useState(null);
  const [over, setOver] = useState(false);

  const tapSingle = (it) => {
    if (over) return;
    if (it.ok) {
      setSel({ [it.id]: true });
      setMsg({ ok: true, text: cfg.okText || '맞아요!' });
      setOver(true);
      setTimeout(() => onDone(makeResult(miss, cfg)), 900);
    } else {
      setMiss((m) => [...m, it.why]);
      setMsg({ ok: false, text: it.why });
    }
  };

  const submit = () => {
    const m = [];
    cfg.items.forEach((it) => {
      if (it.ok && !sel[it.id]) m.push(`'${it.l}'도 필요해요.`);
      if (!it.ok && sel[it.id]) m.push(it.why);
    });
    setOver(true);
    setMsg(m.length ? { ok: false, text: m[0] } : { ok: true, text: '완벽해요!' });
    setTimeout(() => onDone(makeResult(m, cfg)), 1200);
  };

  if (cfg.single) {
    return (
      <TaskFrame cfg={cfg} msg={msg} missCount={miss.length} onQuit={onQuit}>
        <div style={{ width: '100%', borderRadius: 12, overflow: 'hidden', border: '2px solid #5A4636', background: '#FFFFFF' }}>
          <div style={{ display: 'flex', background: '#5A4636', color: '#FFFFFF', fontSize: 12, fontWeight: 800 }}>
            {cfg.cols.map((c, k) => <span key={k} style={{ flex: k === cfg.cols.length - 1 ? '0 0 86px' : '1 1 0', padding: '8px 10px' }}>{c}</span>)}
          </div>
          {cfg.items.map((it) => (
            <div key={it.id} style={{ display: 'flex', alignItems: 'center', borderTop: '1px solid #E6D9C2', fontSize: 13 }}>
              {it.cells.map((c, k) => <span key={k} style={{ flex: '1 1 0', padding: '10px' }}>{c}</span>)}
              <button type="button" onClick={() => tapSingle(it)} style={{ flex: '0 0 86px', alignSelf: 'stretch', minHeight: 48, border: 0, borderLeft: '1px solid #E6D9C2', background: sel[it.id] ? '#E4F3EB' : '#FAF6EE', color: sel[it.id] ? '#134D31' : '#8E7357', fontSize: 12, fontWeight: 800 }}>
                {sel[it.id] ? (cfg.doneMark || '✓') : (cfg.action || '선택')}
              </button>
            </div>
          ))}
        </div>
      </TaskFrame>
    );
  }

  return (
    <TaskFrame cfg={cfg} msg={msg} missCount={0} onQuit={onQuit}
      footer={<button type="button" disabled={over} onClick={submit} style={bigBtn()}>{cfg.submit || '다 골랐어요'}</button>}>
      <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {cfg.items.map((it) => {
          const on = !!sel[it.id];
          return (
            <button key={it.id} type="button" disabled={over} onClick={() => setSel((s) => ({ ...s, [it.id]: !s[it.id] }))} aria-pressed={on}
              style={{ minHeight: 74, padding: '10px 12px', borderRadius: 14, border: `2px solid ${on ? '#2F6BFF' : '#E6D9C2'}`, background: on ? '#E8EEFC' : '#FFFFFF', color: '#2B2118', textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 3 }}>
              <span style={{ fontSize: 14, fontWeight: 800 }}>{on ? '✓ ' : ''}{it.l}</span>
              {it.sub && <span style={{ fontSize: 11, color: '#7A6650', lineHeight: 1.4 }}>{it.sub}</span>}
            </button>
          );
        })}
      </div>
    </TaskFrame>
  );
}
