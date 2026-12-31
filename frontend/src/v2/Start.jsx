// 처음 시작: 스플래시 → 인사 → 방문 만들기 → 저장 안내 (시안 01)
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Icon } from './ui.jsx';
import MakeVisit from './MakeVisit.jsx';
import { getData, update, useBlocked } from '../store.js';
import { placeOf } from '../data/visitPlaces.js';
import mascot from '../assets/3d/mascot.webp';
import phone from '../assets/3d/phone.webp';

// [장소, 왼쪽, 위, 폭, 기울기]
const CROWD = [['airport', 0, 6, 168, 0], ['court', 212, 0, 150, 0], ['er', 96, 92, 190, 0], ['vote', 0, 232, 142, 0], ['license', 206, 262, 168, 0], ['funeral', 128, 322, 112, 0]];

const isIosSafari = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;

const Line = ({ n, tone, title, children, last }) => (
  <li style={{ position: 'relative', display: 'flex', gap: 16, paddingBottom: last ? 0 : 26, listStyle: 'none' }}>
    {!last && <span style={{ position: 'absolute', left: 19, top: 40, bottom: 0, width: 2, background: '#F6D9A0' }} />}
    <span style={{ width: 40, height: 40, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', background: tone ? 'var(--amber)' : '#FFFFFF', color: tone ? 'var(--ink)' : '#A86800', boxShadow: 'var(--card-shadow)' }}><Icon n={n} size={18} /></span>
    <span><b style={{ fontSize: 16 }}>{title}</b><br /><span className="sub">{children}</span></span>
  </li>
);

export default function Start() {
  const nav = useNavigate();
  const [step, setStep] = useState('splash');
  const [already] = useState(() => getData().onboarded);
  const blocked = useBlocked();
  useEffect(() => {
    if (step !== 'splash') return undefined;
    const t = setTimeout(() => setStep('hello'), 1700);
    return () => clearTimeout(t);
  }, [step]);
  if (already) return <Navigate to="/app" replace />;

  if (step === 'splash') {
    return (
      <main className="screen v grad" onClick={() => setStep('hello')} style={{ alignItems: 'center', justifyContent: 'center' }}>
        <img className="float pop-up" src={mascot} alt="" style={{ width: 176 }} />
        <h1 style={{ marginTop: 26, fontSize: 25 }}>플플</h1>
        <p className="sub" style={{ position: 'absolute', bottom: 82 }}>처음 가는 곳, 미리 한 번 다녀오세요</p>
      </main>
    );
  }
  if (step === 'hello') {
    return (
      <main className="screen v grad">
        <div className="scroll v-body" style={{ textAlign: 'center' }}>
          <h1 style={{ marginTop: 72 }}>처음이라<br /><em>떨리는</em> 거예요</h1>
          <p className="sub" style={{ marginTop: 10 }}>같이 미리 가 봐요</p>
          <div aria-hidden="true" style={{ position: 'relative', height: 470, width: 374, margin: '26px -12px 0' }}>
            {CROWD.map(([id, left, top, width], i) => <img key={id} className="float pop-up" src={placeOf(id).img} alt="" style={{ position: 'absolute', left, top, width, animationDelay: `${i * 80}ms, ${520 + i * 380}ms` }} />)}
          </div>
        </div>
        <div className="v-foot"><button type="button" className="cta" onClick={() => setStep('make')}>시작하기</button></div>
      </main>
    );
  }
  if (step === 'make') return <main className="screen v white" style={{ paddingTop: 40 }}><MakeVisit onMade={() => setStep('saved')} /></main>;
  return (
    <main className="screen v white">
      <div className="scroll v-body">
        <img className="float pop-up" src={phone} alt="" style={{ width: 128, margin: '64px auto 26px' }} />
        <h1 style={{ textAlign: 'center', fontSize: 21 }}>기록은 이 휴대폰에만 저장돼요</h1>
        <p className="sub" style={{ textAlign: 'center', marginTop: 6 }}>가입 없이 바로 쓸 수 있어요</p>
        <ul style={{ margin: '36px 12px 0', padding: 0 }}>
          <Line n="check" tone title="지금부터">방문, 체크, 연습 기록이 저장돼요</Line>
          <Line n="save" title="휴대폰을 바꾸기 전">설정에서 기록을 파일로 보관해 주세요</Line>
          <Line n="x" title="앱을 지우면" last>기록이 모두 사라지고 되돌릴 수 없어요</Line>
        </ul>
        {blocked && <p className="note" style={{ marginTop: 24 }}>이 브라우저에서는 기록이 저장되지 않아요. 창을 닫으면 사라져요.</p>}
        {!blocked && isIosSafari() && <p className="note" style={{ marginTop: 24, background: 'var(--amber-soft)', color: '#6B4100' }}>사파리에서는 오래 안 열면 기록이 지워질 수 있어요. 홈 화면에 추가해 두세요.</p>}
      </div>
      <div className="v-foot"><button type="button" className="cta" onClick={() => { update({ onboarded: true }); nav('/app', { replace: true }); }}>알겠어요</button></div>
    </main>
  );
}
