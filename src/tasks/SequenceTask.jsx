import { useState } from 'react';
import { TaskFrame, makeResult } from './common.jsx';

// 그림 속 물건을 올바른 순서로 누르는 체험 (운전석, 법정, 자동출입국심사대)
// cfg.order: [{ ids: [...], say?: '대사' }]  같은 그룹 안에서는 순서 상관없음
export default function SequenceTask({ cfg, onDone, onQuit }) {
  const groups = cfg.order;
  const [gi, setGi] = useState(0);
  const [left, setLeft] = useState(groups[0].ids);
  const [done, setDone] = useState({});
  const [miss, setMiss] = useState([]);
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState(null);
  const finished = gi >= groups.length;

  const tap = (part) => {
    if (finished || done[part.id]) return;
    if (left.includes(part.id)) {
      const nl = left.filter((x) => x !== part.id);
      setDone((d) => ({ ...d, [part.id]: true }));
      setStreak(0);
      setMsg({ ok: true, text: part.ok || `${part.label} ✓` });
      if (nl.length === 0) {
        const ng = gi + 1;
        setGi(ng);
        setLeft(ng < groups.length ? groups[ng].ids : []);
        if (ng >= groups.length) setTimeout(() => onDone(makeResult(miss, cfg)), 900);
      } else setLeft(nl);
    } else {
      const why = cfg.why?.[part.id] || '지금 할 순서가 아니에요.';
      setMiss((m) => [...m, why]);
      setStreak((s) => s + 1);
      setMsg({ ok: false, text: why });
    }
  };

  const hint = streak >= 2 && !finished;
  const say = !finished && groups[gi].say;
  const S = cfg.scene;

  return (
    <TaskFrame cfg={cfg} msg={hint ? { ok: false, text: `${msg?.text || ''} 힌트: 반짝이는 곳을 눌러보세요.` } : msg} missCount={miss.length} onQuit={onQuit}
      footer={<div style={{ fontSize: 12, color: '#8E7357', textAlign: 'center' }}>{finished ? '완료! 결과를 확인해요' : `${gi + 1} / ${groups.length} 단계`}</div>}>
      {say && <div style={{ alignSelf: 'stretch', marginBottom: 8, padding: '8px 12px', borderRadius: 12, background: '#2B2118', color: '#F2E3C6', fontSize: 13, lineHeight: 1.5, fontWeight: 700 }}>{say}</div>}
      <div style={{ position: 'relative', width: S.w, height: S.h, borderRadius: 16, background: S.bg, overflow: 'hidden', flexShrink: 0 }}>
        {S.decor.map((d, k) => (
          <div key={k} style={{ position: 'absolute', left: d[0], top: d[1], width: d[2], height: d[3], background: d[5], color: d[6] || '#FFFFFF', borderRadius: d[7] ?? 6, fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>{d[4]}</div>
        ))}
        {cfg.parts.map((p) => {
          const isDone = !!done[p.id];
          const glow = hint && left.includes(p.id);
          return (
            <button key={p.id} type="button" onClick={() => tap(p)}
              style={{
                position: 'absolute', left: p.x, top: p.y, width: p.w, height: p.h, padding: 2,
                borderRadius: p.round ? '50%' : 10, border: `2px solid ${isDone ? '#1E7A4F' : p.border || '#F2E3C6'}`,
                background: isDone ? '#E4F3EB' : p.bg || 'rgba(255,255,255,0.92)', color: isDone ? '#134D31' : p.color || '#2B2118',
                fontSize: p.fs || 11, lineHeight: 1.25, fontWeight: 800, whiteSpace: 'pre-line',
                boxShadow: glow ? '0 0 0 4px #F2B84B, 0 0 18px #F2B84B' : '0 2px 6px rgba(0,0,0,0.25)', transition: 'all .25s ease-out',
              }}>
              {isDone && p.doneLabel ? p.doneLabel : p.label}
            </button>
          );
        })}
      </div>
    </TaskFrame>
  );
}
