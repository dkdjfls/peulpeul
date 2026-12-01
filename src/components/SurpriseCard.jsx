import { useEffect, useMemo, useRef, useState } from 'react';
import { GRADE } from '../data/surprises.js';
import { sfx, speak } from '../sound.js';

// 돌발 상황 카드: 고르기(제한 시간) → 평가(최선/괜찮음/아쉬움) + 다른 선택지도 보여주기
export default function SurpriseCard({ sp, timer = 0, hints = false, onResolve, onClose }) {
  const options = useMemo(() => sp.options.map((x, i) => ({ ...x, i })).sort(() => Math.random() - 0.5), [sp]);
  const [left, setLeft] = useState(timer);
  const [picked, setPicked] = useState(null); // { grade, option }
  const [showHint, setShowHint] = useState(false);
  const done = useRef(false);

  const resolve = (opt) => {
    if (done.current) return;
    done.current = true;
    const grade = opt ? opt.g : 'timeout';
    sfx(grade === 'best' ? 'ok' : grade === 'ok' ? 'tap' : 'bad');
    setPicked({ grade, option: opt });
    onResolve(grade, opt);
  };

  useEffect(() => { speak(`${sp.who ? sp.who + '. ' : ''}${sp.line}`); }, [sp]);

  useEffect(() => {
    if (!timer || picked) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const l = Math.max(0, timer - (Date.now() - t0) / 1000);
      setLeft(l);
      if (l <= 0) { clearInterval(id); resolve(null); }
    }, 100);
    return () => clearInterval(id);
  }, [timer, picked]);

  const G = picked ? GRADE[picked.grade] : null;
  const urgent = timer && left <= 3;

  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 8, background: 'rgba(30,22,16,0.78)', display: 'flex', alignItems: 'flex-end' }}>
      <div className="slide-up" style={{ width: '100%', maxHeight: '100%', overflowY: 'auto', padding: '18px 18px 22px', borderRadius: '22px 22px 0 0', background: '#F7EFE0', color: '#2B2118' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ padding: '4px 10px', borderRadius: 999, background: '#B23A2E', color: '#FFFFFF', fontSize: 12, fontWeight: 800 }}>⚡ 돌발 상황</span>
          {timer > 0 && !picked && (
            <span style={{ marginLeft: 'auto', fontSize: 15, fontWeight: 800, color: urgent ? '#B23A2E' : '#2B2118' }}>⏱ {Math.ceil(left)}초</span>
          )}
        </div>
        {timer > 0 && !picked && (
          <div style={{ marginTop: 8, height: 6, borderRadius: 3, background: '#E6D9C2', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(left / timer) * 100}%`, background: urgent ? '#B23A2E' : '#F2B84B', transition: 'width .1s linear' }} />
          </div>
        )}

        <h2 style={{ margin: '12px 0 0', fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.4 }}>{sp.title}</h2>
        {sp.story && (
          <div style={{ marginTop: 6, display: 'inline-block', padding: '4px 10px', borderRadius: 8, background: '#EFEAFA', color: '#6B4BB8', fontSize: 12, fontWeight: 800 }}>
            💬 이 상황은 {sp.story.nickname}님의 사연이에요
          </div>
        )}
        <div style={{ marginTop: 10, padding: '12px 14px', borderRadius: 14, background: '#FFFFFF', fontSize: 14, lineHeight: 1.6 }}>
          {sp.who && <div style={{ fontSize: 12, fontWeight: 800, color: '#8E7357', marginBottom: 2 }}>{sp.who}</div>}
          {sp.line}
        </div>

        {!picked && (
          <>
            <div style={{ margin: '14px 0 8px', fontSize: 13, fontWeight: 800, color: '#8E7357' }}>나는 어떻게 할까?</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {options.map((x) => (
                <button key={x.i} type="button" onClick={() => resolve(x)}
                  style={{ minHeight: 50, padding: '10px 14px', borderRadius: 12, border: '1.5px solid #E6D9C2', background: '#FFFFFF', color: '#2B2118', fontSize: 14, lineHeight: 1.45, fontWeight: 700, textAlign: 'left' }}>
                  {x.t}
                </button>
              ))}
            </div>
            {hints && sp.hint && (
              showHint
                ? <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: '#FFF6DE', color: '#6B4A12', fontSize: 13, lineHeight: 1.5 }}>💡 {sp.hint}</div>
                : <button type="button" onClick={() => setShowHint(true)} style={{ marginTop: 10, minHeight: 40, padding: '0 14px', borderRadius: 20, border: '1px dashed #C9B48E', background: 'transparent', color: '#6B4A12', fontSize: 13, fontWeight: 700 }}>💡 힌트 보기</button>
            )}
          </>
        )}

        {picked && (
          <>
            <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 14, background: G.bg, color: G.color }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800 }}>
                <span>{G.name}{picked.grade === 'best' ? ' 👍' : ''}</span>
                <span style={{ fontSize: 13 }}>침착함 {G.calm > 0 ? '+' : ''}{G.calm}</span>
              </div>
              <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.6 }}>
                {picked.option ? picked.option.f : '너무 오래 고민했어요. 실제로도 당황하면 몸이 굳기 쉬워요. 아래 방법들을 기억해 둬요.'}
              </div>
            </div>
            <div style={{ margin: '14px 0 8px', fontSize: 13, fontWeight: 800, color: '#8E7357' }}>이럴 땐 이렇게도 할 수 있어요</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sp.options.map((x, k) => {
                const g = GRADE[x.g];
                const mine = picked.option?.t === x.t;
                return (
                  <div key={k} style={{ padding: '10px 12px', borderRadius: 12, background: '#FFFFFF', border: mine ? '2px solid #2B2118' : '1px solid #E6D9C2' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <span style={{ flexShrink: 0, padding: '2px 8px', borderRadius: 6, background: g.bg, color: g.color, fontSize: 11, fontWeight: 800 }}>{g.name}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.45 }}>{x.t}{mine && <span style={{ color: '#8E7357', fontWeight: 600 }}> · 내 선택</span>}</span>
                    </div>
                    {!mine && <div style={{ marginTop: 4, fontSize: 12, lineHeight: 1.5, color: '#6B5A48' }}>{x.f}</div>}
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={onClose}
              style={{ marginTop: 14, width: '100%', minHeight: 50, borderRadius: 14, border: 'none', background: '#2B2118', color: '#F2B84B', fontSize: 16, fontWeight: 800 }}>계속하기</button>
          </>
        )}
      </div>
    </div>
  );
}
