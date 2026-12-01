import { useRef, useState } from 'react';
import { TaskFrame, makeResult, bigBtn, localPoint } from './common.jsx';

// 장례식장 제단: 초 켜기 → 향 집기 → 촛불에 붙이기 → 흔들어 끄기 → 향로에 꽂기 → 공수 → 두 번 절
const GUIDE = {
  candle: '초가 꺼져 있어요. 라이터를 들어 초에 불을 붙이세요.',
  take: '향꽂이에서 향을 하나 집으세요.',
  light: '향 끝을 촛불에 대어 불을 붙이세요.',
  out: '향에 불꽃이 붙었어요! 불꽃을 꺼야 해요.',
  place: '연기가 나는 향을 향로에 꽂으세요.',
  gender: '절하기 전에 손 모양(공수)을 정해요. 나는?',
  hands: '상갓집에서는 어느 손이 위로 갈까요?',
  bow: '영정을 향해 절하세요. 몇 번 할까요?',
};

export default function RitualTask({ cfg, onDone, onQuit }) {
  const [phase, setPhase] = useState('candle');
  const [hold, setHold] = useState(null); // 'lighter' | 'incense'
  const [candle, setCandle] = useState(false);
  const [flame, setFlame] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [gender, setGender] = useState(null);
  const [bows, setBows] = useState(0);
  const [bowing, setBowing] = useState(false);
  const [miss, setMiss] = useState([]);
  const [msg, setMsg] = useState(null);
  const shake = useRef({ x: null, dir: 0, n: 0 });
  const padRef = useRef();
  const [shakes, setShakes] = useState(0);

  const wrong = (why) => { setMiss((m) => [...m, why]); setMsg({ ok: false, text: why }); };
  const ok = (text, next) => { setMsg({ ok: true, text }); if (next) setPhase(next); };

  const tapLighter = () => {
    if (phase !== 'candle') return wrong('초는 이미 켜져 있어요.');
    setHold('lighter'); ok('라이터를 들었어요. 이제 초를 누르세요.');
  };
  const tapCandle = () => {
    if (phase === 'candle') {
      if (hold !== 'lighter') return setMsg({ ok: false, text: '불을 붙일 라이터부터 들어요.' });
      setCandle(true); setHold(null); return ok('촛불이 켜졌어요.', 'take');
    }
    if (phase === 'light') { setFlame(true); return ok('향에 불이 붙었어요.', 'out'); }
    if (phase === 'take') return wrong('향을 먼저 집어야 해요.');
    if (phase === 'place') return wrong('향은 촛대가 아니라 향로에 꽂아요.');
    return wrong('촛불은 그대로 두세요. 끄지 않아요.');
  };
  const tapIncense = () => {
    if (phase === 'candle') return wrong('초가 꺼져 있어 향을 붙일 수 없어요. 초부터 켜요.');
    if (phase !== 'take') return;
    setHold('incense'); ok('향을 하나 집었어요.', 'light');
  };
  const tapBurner = () => {
    if (phase === 'place') { setPlaced(true); setHold(null); return ok('향로에 바르게 꽂았어요.', 'gender'); }
    if (phase === 'light' || phase === 'take') return wrong('불을 붙인 향을 꽂아요. 먼저 촛불에 붙여요.');
    if (phase === 'out') return wrong('불꽃이 붙은 채로 꽂으면 안 돼요. 먼저 꺼요.');
  };
  const blow = () => { wrong('향불을 입으로 불면 실례예요. 손으로 가볍게 흔들어 꺼요.'); setFlame(false); setPhase('place'); };
  const onShake = (e) => {
    if (phase !== 'out' || e.buttons === 0) return;
    const { x } = localPoint(e, padRef.current);
    const s = shake.current;
    if (s.x == null) { s.x = x; return; }
    const dx = x - s.x;
    if (Math.abs(dx) < 14) return;
    const dir = Math.sign(dx);
    if (dir !== s.dir) { s.n += 1; s.dir = dir; setShakes(s.n); }
    s.x = x;
    if (s.n >= 5) { setFlame(false); ok('손으로 흔들어 불꽃을 껐어요. 연기만 나요.', 'place'); }
  };
  const pickHands = (rightTop) => {
    const correct = gender === 'm' ? rightTop : !rightTop;
    if (correct) ok(`맞아요. 상갓집에서는 ${gender === 'm' ? '남자는 오른손' : '여자는 왼손'}이 위예요.`, 'bow');
    else wrong('상갓집(흉사)에서는 평소와 반대로 남자는 오른손, 여자는 왼손이 위로 가요.');
  };
  const bow = () => {
    if (bowing) return;
    setBowing(true);
    setTimeout(() => { setBowing(false); setBows((b) => b + 1); }, 700);
  };
  const endBow = () => {
    const m = [...miss];
    if (bows !== 2) m.push(bows < 2 ? '영정에는 두 번 절해요.' : `절을 ${bows}번 했어요. 영정에는 두 번이에요.`);
    setMsg(bows === 2 ? { ok: true, text: '두 번 절하고 한 걸음 물러났어요.' } : { ok: false, text: m[m.length - 1] });
    setMiss(m);
    setTimeout(() => onDone(makeResult(m, cfg)), 1000);
  };

  const obj = (extra) => ({ position: 'absolute', border: 0, borderRadius: 8, fontSize: 11, fontWeight: 800, ...extra });

  return (
    <TaskFrame cfg={cfg} msg={msg || { ok: true, text: GUIDE[phase] }} missCount={miss.length} onQuit={onQuit}
      footer={
        phase === 'out' ? <button type="button" onClick={blow} style={{ ...bigBtn('#FFFFFF', '#2B2118'), border: '1px solid #D9C9AE' }}>입으로 후 불어서 끄기</button>
          : phase === 'bow' ? <div style={{ display: 'flex', gap: 8 }}><button type="button" onClick={bow} style={bigBtn('#2F6BFF')}>절하기 ({bows}번)</button><button type="button" onClick={endBow} style={{ ...bigBtn('#FFFFFF', '#2B2118'), border: '1px solid #D9C9AE' }}>절 마치기</button></div>
            : null
      }>
      {['gender', 'hands', 'bow'].includes(phase) ? (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <div style={{ fontSize: 15, fontWeight: 800 }}>{GUIDE[phase]}</div>
          {phase === 'gender' && (
            <div style={{ display: 'flex', gap: 10, width: '100%' }}>
              {[['m', '남자'], ['f', '여자']].map(([g, l]) => (
                <button key={g} type="button" onClick={() => { setGender(g); setMsg(null); setPhase('hands'); }} style={{ ...bigBtn('#FFFFFF', '#2B2118'), border: '2px solid #D9C9AE', minHeight: 70 }}>{l}</button>
              ))}
            </div>
          )}
          {phase === 'hands' && (
            <div style={{ display: 'flex', gap: 12 }}>
              {[true, false].map((rightTop) => (
                <button key={String(rightTop)} type="button" onClick={() => pickHands(rightTop)} style={{ width: 150, padding: 12, borderRadius: 16, border: '2px solid #D9C9AE', background: '#FFFFFF' }}>
                  <Hands rightTop={rightTop} />
                  <div style={{ marginTop: 6, fontSize: 14, fontWeight: 800 }}>{rightTop ? '오른손이 위' : '왼손이 위'}</div>
                </button>
              ))}
            </div>
          )}
          {phase === 'bow' && <Bower bowing={bowing} count={bows} />}
        </div>
      ) : (
        <div style={{ position: 'relative', width: 350, height: 360, borderRadius: 16, background: '#E2E5EA' }}>
          <div style={{ position: 'absolute', left: 120, top: 14, width: 110, height: 130, borderRadius: 4, background: '#2B2F36', border: '6px solid #1B1E23', color: '#9AA2AE', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>영정</div>
          <div style={{ position: 'absolute', left: 14, top: 200, width: 322, height: 26, borderRadius: 4, background: '#5A4636' }} />
          <div style={{ position: 'absolute', left: 14, top: 226, width: 322, height: 120, background: '#6B5442', borderRadius: '0 0 6px 6px' }} />
          {/* 초 */}
          <button type="button" onClick={tapCandle} aria-label="초" style={obj({ left: 46, top: 120, width: 44, height: 80, background: 'transparent' })}>
            {candle && <span style={{ position: 'absolute', left: 14, top: 0, width: 16, height: 24, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: '#F2B84B', boxShadow: '0 0 14px #F2B84B' }} />}
            <span style={{ position: 'absolute', left: 12, top: 24, width: 20, height: 56, borderRadius: 3, background: '#FFFFFF', border: '1px solid #D9C9AE' }} />
          </button>
          {/* 향로 */}
          <button type="button" onClick={tapBurner} style={obj({ left: 140, top: 160, width: 70, height: 40, background: '#8E7357', color: '#FFFFFF', borderRadius: '6px 6px 20px 20px' })}>
            {placed && <span style={{ position: 'absolute', left: 33, top: -36, width: 3, height: 36, background: '#5A4636' }} />}
            향로
          </button>
          {/* 향꽂이 */}
          <button type="button" onClick={tapIncense} style={obj({ left: 236, top: 150, width: 46, height: 50, background: '#C9B48E', color: '#2B2118' })}>향</button>
          {/* 라이터 */}
          <button type="button" onClick={tapLighter} style={obj({ left: 290, top: 170, width: 44, height: 30, background: hold === 'lighter' ? '#F2B84B' : '#B23A2E', color: '#FFFFFF' })}>라이터</button>
          {/* 내 손 */}
          <div style={{ position: 'absolute', left: 14, top: 236, width: 322, fontSize: 12, fontWeight: 700, color: '#F2E3C6', textAlign: 'center' }}>
            손에 든 것: {hold === 'lighter' ? '라이터' : hold === 'incense' ? (flame ? '불꽃 붙은 향' : phase === 'place' ? '연기 나는 향' : '향') : '없음'}
          </div>
          {phase === 'out' && (
            <div ref={padRef} onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} shake.current.x = null; }} onPointerMove={onShake}
              style={{ position: 'absolute', left: 30, top: 260, width: 290, height: 80, borderRadius: 12, background: 'rgba(242,184,75,0.25)', border: '2px dashed #F2B84B', color: '#FFFFFF', fontSize: 13, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', textAlign: 'center' }}>
              ← 여기를 누른 채 좌우로 흔들기 → <br />({Math.min(shakes, 5)}/5)
            </div>
          )}
        </div>
      )}
    </TaskFrame>
  );
}

function Hands({ rightTop }) {
  const back = rightTop ? '#E8C9A6' : '#F2D9BC';
  const front = rightTop ? '#F2D9BC' : '#E8C9A6';
  return (
    <svg aria-hidden="true" width="110" height="70" viewBox="0 0 110 70">
      <rect x="18" y="26" width="74" height="26" rx="13" fill={back} stroke="#8E7357" strokeWidth="2" />
      <rect x="18" y="16" width="74" height="26" rx="13" fill={front} stroke="#5A4636" strokeWidth="2.5" />
      <text x="55" y="34" textAnchor="middle" fontSize="11" fontWeight="800" fill="#5A4636">{rightTop ? '오른손' : '왼손'}</text>
    </svg>
  );
}

function Bower({ bowing, count }) {
  return (
    <svg aria-hidden="true" width="200" height="170" viewBox="0 0 200 170">
      <rect x="70" y="4" width="60" height="40" rx="3" fill="#2B2F36" />
      {bowing ? (
        <g stroke="#2B2118" strokeWidth="6" strokeLinecap="round" fill="none">
          <circle cx="68" cy="140" r="11" fill="#2B2118" />
          <path d="M80 138 Q110 120 135 140 M135 140 L150 158 M80 146 L100 158" />
        </g>
      ) : (
        <g stroke="#2B2118" strokeWidth="6" strokeLinecap="round" fill="none">
          <circle cx="100" cy="70" r="11" fill="#2B2118" />
          <path d="M100 82 V126 M100 126 L88 160 M100 126 L112 160 M86 100 H114" />
        </g>
      )}
      <text x="190" y="166" textAnchor="end" fontSize="13" fontWeight="800" fill="#2F6BFF">{count}번</text>
    </svg>
  );
}
