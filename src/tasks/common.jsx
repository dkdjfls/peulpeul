// 체험형 문제 공통 부품
import { useEffect, useRef } from 'react';
import { sfx } from '../sound.js';
export const scoreOf = (m) => (m === 0 ? 10 : m === 1 ? 5 : m === 2 ? 0 : -5);

// 실수 목록으로 결과 만들기 → Play 화면이 점수/피드백/오답노트에 사용
export function makeResult(miss, cfg, forceP) {
  const uniq = [...new Set(miss)];
  const p = forceP ?? scoreOf(miss.length);
  const head = miss.length === 0 ? '실수 없이 해냈어요! ' : `실수 ${miss.length}번 · ${uniq.slice(0, 2).join(' ')} `;
  return { p, f: head + (cfg.final || ''), summary: miss.length ? uniq.join(' / ') : '실수 없음', best: cfg.best };
}

// 화면 배율(DeviceFrame scale)을 고려한 요소 안 좌표
export const localPoint = (e, el) => {
  const r = el.getBoundingClientRect();
  const k = el.offsetWidth / r.width;
  return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
};

export function TaskFrame({ cfg, msg, missCount, onQuit, children, footer }) {
  // 실수가 늘 때마다 효과음 (마이 > 설정 > 효과음)
  const prev = useRef(missCount);
  useEffect(() => {
    if (missCount > prev.current) sfx('bad');
    prev.current = missCount;
  }, [missCount]);
  return (
    <div style={{ width: '100%', height: '100%', overflowY: 'auto', background: '#F7EFE0', color: '#2B2118', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '14px 18px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ padding: '4px 10px', borderRadius: 999, background: '#2B2118', color: '#F2B84B', fontSize: 12, fontWeight: 800 }}>직접 해보기</span>
        <button type="button" onClick={onQuit} style={{ minHeight: 36, padding: '0 12px', border: '1px solid #D9C9AE', borderRadius: 10, background: '#FFFFFF', fontSize: 12, fontWeight: 700, color: '#6B5A48' }}>그만두기</button>
      </div>
      <div style={{ padding: '10px 18px 0' }}>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em' }}>{cfg.title}</h2>
        {cfg.intro && <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.55, color: '#6B5A48' }}>{cfg.intro}</p>}
        {cfg.scenario && (
          <div style={{ marginTop: 8, padding: '8px 12px', borderRadius: 12, background: '#FFFFFF', border: '1px dashed #C9B48E', fontSize: 12, lineHeight: 1.6 }}>
            {cfg.scenario.map((s, k) => <div key={k}>· {s}</div>)}
          </div>
        )}
      </div>
      <div style={{ flex: '1 0 auto', padding: '10px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
      <div style={{ padding: '0 18px', minHeight: 50 }}>
        <div key={`m${missCount}`} className={missCount ? 'shake-x' : ''} style={{ padding: '9px 12px', borderRadius: 12, fontSize: 13, lineHeight: 1.5, fontWeight: 700, background: !msg ? '#EFE4CF' : msg.ok ? '#E4F3EB' : '#FBEAE7', color: !msg ? '#6B5A48' : msg.ok ? '#134D31' : '#7A2318' }}>
          {msg ? msg.text : '차례대로 눌러서 직접 해보세요.'}
          <span style={{ float: 'right', fontWeight: 800, color: missCount ? '#B23A2E' : '#8E7357' }}>실수 {missCount}</span>
        </div>
      </div>
      <div style={{ padding: '10px 18px 18px', minHeight: 20 }}>{footer}</div>
    </div>
  );
}

export const bigBtn = (bg = '#2B2118', fg = '#FFFFFF') => ({ width: '100%', minHeight: 50, border: 0, borderRadius: 14, background: bg, color: fg, fontSize: 15, fontWeight: 800 });
