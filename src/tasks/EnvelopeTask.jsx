import { useState } from 'react';
import { TaskFrame, makeResult } from './common.jsx';

// 부의금 봉투 쓰고 내기 (장례식장 접수대)
const WORDS = [
  { l: '부의\n賻儀', ok: true },
  { l: '근조\n謹弔', ok: true },
  { l: '축 결혼\n祝 結婚', why: '축(祝)은 결혼식처럼 기쁜 일에 쓰는 말이에요.' },
  { l: '축 발전\n祝 發展', why: '개업·승진 축하 봉투에 쓰는 말이에요.' },
  { l: '사례\n謝禮', why: '사례는 고마움의 답례로 주는 봉투예요.' },
];
const SPOTS = [
  { id: 'tr', l: '오른쪽 위', x: 196, y: 12 },
  { id: 'c', l: '가운데', x: 108, y: 52 },
  { id: 'bl', l: '왼쪽 아래', x: 12, y: 92, ok: true },
  { id: 'br', l: '오른쪽 아래', x: 196, y: 92 },
];
const PUT = [
  { l: '부의함에 넣기', ok: true },
  { l: '상주에게 직접 건네기', why: '부의금은 상주에게 직접 건네지 않고 부의함이나 접수대에 내요.' },
  { l: '조객록 사이에 끼워두기', why: '조객록은 이름만 쓰는 곳이에요. 봉투는 부의함에 넣어요.' },
];

export default function EnvelopeTask({ cfg, onDone, onQuit }) {
  const [phase, setPhase] = useState('front');
  const [word, setWord] = useState(null);
  const [miss, setMiss] = useState([]);
  const [msg, setMsg] = useState({ ok: true, text: '봉투 앞면 가운데에 쓸 말을 고르세요.' });
  const wrong = (why) => { setMiss((m) => [...m, why]); setMsg({ ok: false, text: why }); };

  const env = { position: 'relative', width: 300, height: 150, borderRadius: 6, background: '#FFFFFF', border: '2px solid #D9C9AE', boxShadow: '0 4px 10px rgba(0,0,0,0.12)' };

  return (
    <TaskFrame cfg={cfg} msg={msg} missCount={miss.length} onQuit={onQuit}>
      <div style={{ fontSize: 12, fontWeight: 800, color: '#8E7357', marginBottom: 6 }}>{phase === 'front' ? '봉투 앞면' : phase === 'back' ? '봉투 뒷면' : '접수대'}</div>

      {phase === 'front' && (
        <>
          <div style={env}>
            {word && <div style={{ position: 'absolute', left: 0, right: 0, top: 30, textAlign: 'center', fontSize: 26, fontWeight: 800, whiteSpace: 'pre-line', lineHeight: 1.2, fontFamily: 'serif' }}>{word}</div>}
          </div>
          <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {WORDS.map((w) => (
              <button key={w.l} type="button" onClick={() => {
                if (w.ok) { setWord(w.l); setMsg({ ok: true, text: '잘했어요. 이제 뒷면에 이름을 쓸 자리를 골라요.' }); setTimeout(() => setPhase('back'), 900); }
                else wrong(w.why);
              }} style={{ minWidth: 96, minHeight: 56, borderRadius: 12, border: '2px solid #D9C9AE', background: '#FFFFFF', fontSize: 13, fontWeight: 800, whiteSpace: 'pre-line', lineHeight: 1.3 }}>{w.l}</button>
            ))}
          </div>
        </>
      )}

      {phase === 'back' && (
        <div style={env}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 40, borderBottom: '1px dashed #D9C9AE' }} />
          {SPOTS.map((s) => (
            <button key={s.id} type="button" onClick={() => {
              if (s.ok) { setMsg({ ok: true, text: '이름을 썼어요. 이제 봉투를 어디에 낼까요?' }); setTimeout(() => setPhase('put'), 900); }
              else wrong('이름은 봉투 뒷면 왼쪽 아래에 써요.');
            }} style={{ position: 'absolute', left: s.x, top: s.y, width: 88, height: 44, borderRadius: 8, border: '2px dashed #8E7357', background: 'rgba(242,184,75,0.12)', fontSize: 11, fontWeight: 800, color: '#6B5A48' }}>{s.l}<br />이름 쓰기</button>
          ))}
        </div>
      )}

      {phase === 'put' && (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ alignSelf: 'center', width: 140, height: 70, borderRadius: 6, background: '#FFFFFF', border: '2px solid #D9C9AE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'serif', fontWeight: 800, whiteSpace: 'pre-line', textAlign: 'center', lineHeight: 1.1 }}>{word}</div>
          {PUT.map((p) => (
            <button key={p.l} type="button" onClick={() => {
              if (p.ok) { setMsg({ ok: true, text: '부의함에 넣고 조객록에 이름을 남겼어요.' }); setTimeout(() => onDone(makeResult(miss, cfg)), 900); }
              else wrong(p.why);
            }} style={{ minHeight: 54, borderRadius: 14, border: '2px solid #D9C9AE', background: '#FFFFFF', fontSize: 15, fontWeight: 800 }}>{p.l}</button>
          ))}
        </div>
      )}
    </TaskFrame>
  );
}
