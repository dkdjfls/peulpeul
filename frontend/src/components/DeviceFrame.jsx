import { createContext, useContext, useEffect, useState } from 'react';

const W = 390;
const H = 844;
const SHORT = 740; // 주소창이 보이는 휴대폰 브라우저처럼 낮은 화면. v2.css의 .short 가 간격과 그림을 줄여요

// 앱 화면 높이 (휴대폰에선 기기 화면 비율에 따라 달라져요)
const AppHeight = createContext(H);
export const useAppHeight = () => useContext(AppHeight);

// 휴대폰: 폭을 꽉 채우고(390px 기준으로 확대/축소), 높이는 기기 화면에 맞춰요.
// PC: 390x844 폰 모양 프레임 안에 보여요.
export default function DeviceFrame({ children }) {
  const [view, setView] = useState(measure);

  useEffect(() => {
    const onResize = () => setView(measure());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className={'stage' + (view.framed ? ' framed' : '')}>
      <div className={`device${view.h < SHORT ? ' short' : ''}`} style={{ transform: `scale(${view.scale})`, '--app-h': `${view.h}px` }}>
        <AppHeight.Provider value={view.h}>{children}</AppHeight.Provider>
      </div>
    </div>
  );
}

function measure() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const framed = vw > 600; // 넓은 화면(PC)이면 프레임 표시
  if (!framed) {
    const scale = vw / W;
    const h = Math.round(vh / scale);
    // 가로로 눕힌 폰처럼 너무 낮으면 예전처럼 화면 전체를 축소해서 보여줘요
    if (h >= 600) return { scale, framed, h };
  }
  const pad = framed ? 60 : 0;
  return { scale: Math.min((vw - pad) / W, (vh - pad) / H), framed, h: H };
}
