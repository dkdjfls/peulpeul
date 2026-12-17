import { useEffect, useMemo, useRef, useState } from 'react';
import { GRADE } from '../data/surprises.js';
import { sfx, speak } from '../sound.js';
import { isReducedMotion } from '../settings.js';

// 돌발 상황 카드: 고르기(제한 시간) → 평가(최선/괜찮음/아쉬움) + 다른 선택지도 보여주기
// 2026-12-16 개편 연출 ("도장 쾅", styles.css 참고)
//  - 서류가 아래에서 밀려 올라오고 제목 → 대사 → 선택지가 차례로 놓여요
//  - 남은 시간: 막대가 줄어들고, 마지막 3초는 숫자가 초마다 맥박 + 서류 가장자리가 빨갛게
//  - 고르면 고른 칸이 진해지고 나머지는 흐려진 뒤(0.28초) 판정 도장이 찍혀요
//  - 계속하기: 서류가 아래로 빠르게 내려가요 (들어올 때보다 짧게)
const INK = '#1D2433';
const SEAL = '#C8372D';
const REVEAL_MS = 280;
const EXIT_MS = 220;

export default function SurpriseCard({ sp, timer = 0, hints = false, onResolve, onClose }) {
  const options = useMemo(() => sp.options.map((x, i) => ({ ...x, i })).sort(() => Math.random() - 0.5), [sp]);
  const [left, setLeft] = useState(timer);
  const [picked, setPicked] = useState(null); // { grade, option }
  const [reveal, setReveal] = useState(false); // 판정 화면을 보여줄 때 (고른 직후 잠깐 뒤)
  const [leaving, setLeaving] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const done = useRef(false);
  const revealT = useRef();
  const leaveT = useRef();

  const resolve = (opt) => {
    if (done.current) return;
    done.current = true;
    const grade = opt ? opt.g : 'timeout';
    sfx(grade === 'best' ? 'ok' : grade === 'ok' ? 'tap' : 'bad');
    setPicked({ grade, option: opt });
    onResolve(grade, opt);
    // 시간 초과나 동작 줄이기면 바로, 아니면 고른 칸을 잠깐 보여준 뒤 판정
    revealT.current = setTimeout(() => setReveal(true), opt && !isReducedMotion() ? REVEAL_MS : 0);
  };
  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    leaveT.current = setTimeout(onClose, isReducedMotion() ? 0 : EXIT_MS);
  };
  useEffect(() => () => { clearTimeout(revealT.current); clearTimeout(leaveT.current); }, []);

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
  const urgent = timer > 0 && !picked && left <= 3;
  const sec = Math.ceil(left);
  const stampColor = picked && (picked.grade === 'best' ? '#1E7A4F' : picked.grade === 'ok' ? '#9A5A12' : SEAL);

  return (
    <div className={leaving ? 'scrim-out' : 'scrim-in'} style={{ position: 'absolute', inset: 0, zIndex: 8, background: 'rgba(16,19,26,0.72)', display: 'flex', alignItems: 'flex-end' }}>
      {/* 바깥: 올라오기/내려가기만 담당. 안쪽: 마지막 3초 맥박만 담당
          (한 요소에 두 애니메이션을 번갈아 걸면 맥박이 풀릴 때 올라오기가 처음부터 다시 재생돼요) */}
      <div className={leaving ? 'sheet-out' : 'sheet-in'} style={{ width: '100%', maxHeight: '100%', display: 'flex', borderRadius: '18px 18px 0 0' }}>
      <div role="dialog" aria-modal="true" aria-labelledby={`sp-${sp.id}`}
        className={urgent ? 'urgent-edge' : ''}
        style={{ width: '100%', maxHeight: '100%', overflowY: 'auto', padding: '16px 18px 22px', borderRadius: '18px 18px 0 0', background: 'var(--paper)', color: INK, outline: urgent ? `2px solid ${SEAL}` : '2px solid transparent', outlineOffset: -2, transition: 'outline-color 200ms ease' }}>
        {/* 손잡이 + 머리줄 */}
        <div aria-hidden="true" style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--rule-2)', margin: '0 auto 12px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ padding: '4px 10px', borderRadius: 6, border: `1.5px solid ${SEAL}`, color: SEAL, fontSize: 12, fontWeight: 900, letterSpacing: '0.02em', transform: 'rotate(-2deg)' }}>돌발 상황</span>
          {timer > 0 && !picked && (
            <span className="num" aria-live="off" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'baseline', gap: 2, fontSize: 15, fontWeight: 800, color: urgent ? SEAL : INK, transition: 'color 200ms ease' }}>
              <span key={urgent ? sec : 'calm'} className={urgent ? 'tick' : ''} style={{ fontSize: urgent ? 22 : 17, lineHeight: 1 }}>{sec}</span>초
            </span>
          )}
        </div>
        {timer > 0 && !picked && (
          <div role="progressbar" aria-label="남은 시간" aria-valuemin={0} aria-valuemax={timer} aria-valuenow={sec}
            style={{ marginTop: 10, height: 6, borderRadius: 3, background: 'var(--rule)', overflow: 'hidden' }}>
            <div style={{ height: '100%', borderRadius: 3, background: urgent ? SEAL : '#F2B84B', transformOrigin: 'left center', transform: `scaleX(${left / timer})`, transition: 'transform 100ms linear, background-color 200ms ease' }} />
          </div>
        )}

        <h2 id={`sp-${sp.id}`} className="rise" style={{ animationDelay: '140ms', margin: '14px 0 0', fontSize: 21, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.35 }}>{sp.title}</h2>
        {sp.story && (
          <div className="rise" style={{ animationDelay: '170ms', marginTop: 6, display: 'inline-block', padding: '4px 10px', borderRadius: 6, background: '#EFEAFA', color: '#5B3FA6', fontSize: 12, fontWeight: 800 }}>
            이 상황은 {sp.story.nickname}님의 사연이에요
          </div>
        )}
        {/* 상대의 말: 말풍선처럼 왼쪽 위 꼬리 */}
        <div className="rise" style={{ animationDelay: '200ms', position: 'relative', marginTop: 12, padding: '12px 14px', borderRadius: '4px 14px 14px 14px', background: 'var(--sheet)', boxShadow: '0 1px 0 var(--rule)', fontSize: 14, lineHeight: 1.6 }}>
          {sp.who && <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--label)', marginBottom: 2 }}>{sp.who}</div>}
          {sp.line}
        </div>

        {!reveal && (
          <>
            <div className="rise" style={{ animationDelay: '240ms', margin: '16px 0 8px', fontSize: 13, fontWeight: 800, color: 'var(--label)' }}>나는 어떻게 할까?</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {options.map((x, k) => {
                const mine = picked?.option?.i === x.i;
                return (
                  <button key={x.i} type="button" onClick={() => resolve(x)} disabled={!!picked}
                    className={'press rise' + (picked && !mine ? ' dim-out' : '')}
                    style={{ animationDelay: `${280 + k * 55}ms`, minHeight: 50, padding: '10px 14px', borderRadius: 12, border: `1.5px solid ${mine ? INK : 'var(--rule)'}`, background: mine ? INK : 'var(--sheet)', color: mine ? '#FFFFFF' : INK, fontSize: 14, lineHeight: 1.45, fontWeight: 700, textAlign: 'left', cursor: picked ? 'default' : 'pointer', transition: 'transform 140ms var(--ease-out), opacity 200ms var(--ease-out), filter 200ms var(--ease-out), background-color 160ms ease, color 160ms ease' }}>
                    {x.t}
                  </button>
                );
              })}
            </div>
            {hints && sp.hint && !picked && (
              showHint
                ? <div className="rise" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: '#FFF4D6', color: '#6B4A12', fontSize: 13, lineHeight: 1.5 }}>{sp.hint}</div>
                : <button type="button" onClick={() => setShowHint(true)} style={{ marginTop: 10, minHeight: 44, padding: '0 14px', borderRadius: 22, border: '1px dashed var(--rule-2)', background: 'transparent', color: '#6B4A12', fontSize: 13, fontWeight: 700 }}>힌트 보기</button>
            )}
          </>
        )}

        {reveal && G && (
          <>
            {/* 판정: 도장 + 침착함 변화 + 설명 */}
            <div className="rise" style={{ position: 'relative', marginTop: 16, padding: '14px 14px 14px 96px', minHeight: 84, borderRadius: 12, background: G.bg, color: G.color }}>
              <span className="stamp stamp-in" style={{ position: 'absolute', left: 12, top: 14, '--rot': '-10deg', padding: '6px 8px', minWidth: 70, color: stampColor, fontSize: 16, lineHeight: 1.1, background: 'rgba(255,255,255,0.55)', boxShadow: `inset 0 0 0 2px ${G.bg}, inset 0 0 0 4px currentColor` }}>
                {G.name}
              </span>
              <span key={picked.grade} className="calm-float num" style={{ position: 'absolute', right: 12, top: 10, fontSize: 13, fontWeight: 800 }}>
                침착함 {G.calm > 0 ? '+' : ''}{G.calm}
              </span>
              <div style={{ paddingTop: 18, fontSize: 13, lineHeight: 1.6 }}>
                {picked.option ? picked.option.f : '너무 오래 고민했어요. 실제로도 당황하면 몸이 굳기 쉬워요. 아래 방법들을 기억해 둬요.'}
              </div>
            </div>
            <div className="rise" style={{ animationDelay: '120ms', margin: '16px 0 8px', fontSize: 13, fontWeight: 800, color: 'var(--label)' }}>이럴 땐 이렇게도 할 수 있어요</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sp.options.map((x, k) => {
                const g = GRADE[x.g];
                const mine = picked.option?.t === x.t;
                return (
                  <div key={k} className="rise" style={{ animationDelay: `${160 + k * 50}ms`, padding: '10px 12px', borderRadius: 10, background: 'var(--sheet)', border: mine ? `2px solid ${INK}` : '1px solid var(--rule)' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <span style={{ flexShrink: 0, padding: '2px 8px', borderRadius: 6, background: g.bg, color: g.color, fontSize: 11, fontWeight: 800 }}>{g.name}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.45 }}>{x.t}{mine && <span style={{ color: 'var(--label)', fontWeight: 600 }}> · 내 선택</span>}</span>
                    </div>
                    {!mine && <div style={{ marginTop: 4, fontSize: 12, lineHeight: 1.5, color: 'var(--muted)' }}>{x.f}</div>}
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={leave} className="press rise"
              style={{ animationDelay: '320ms', marginTop: 14, width: '100%', minHeight: 50, borderRadius: 12, border: 'none', background: INK, color: '#F2B84B', fontSize: 16, fontWeight: 800 }}>계속하기</button>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
