import { useEffect, useState } from 'react';

const W = 390;
const H = 844;

// 시안은 390x844 기준 고정 레이아웃이라, 화면 크기에 맞춰 통째로 확대/축소합니다.
// 휴대폰에서는 꽉 차게, PC에서는 폰 모양 프레임 안에 보여요.
export default function DeviceFrame({ children }) {
  const [view, setView] = useState(measure);

  useEffect(() => {
    const onResize = () => setView(measure());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className={'stage' + (view.framed ? ' framed' : '')}>
      <div className="device" style={{ transform: `scale(${view.scale})` }}>{children}</div>
    </div>
  );
}

function measure() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const framed = vw > 600; // 넓은 화면(PC)이면 프레임 표시
  const pad = framed ? 60 : 0;
  const scale = Math.min((vw - pad) / W, (vh - pad) / H);
  return { scale, framed };
}
