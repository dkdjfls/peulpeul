import { useEffect, useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { saveResume } from '../resume.js';
import PLANS from '../data/plans.json';
import { LearnHeader, LearnFooter } from './LearnFuneral.jsx';
import { ZoomIcon } from '../components/Icons.jsx';
import { PLAN, gridBg, roomFill, fixLook, isDoor } from '../components/planStyle.js';

// 평면도 색: 데이터(plans.json)의 색은 그대로 두고 상황극 평면도와 같은 규칙으로 다시 칠해요
const plainText = (html = '') => String(html).replace(/<[^>]+>/g, ' ').trim();
const planLook = (it) => {
  const bg = it.style.background;
  if (it.k === 'r') return { ...it.style, background: `${gridBg()}, ${roomFill(bg, plainText(it.html))}`, border: `2px solid ${PLAN.wall}`, color: PLAN.label };
  const name = plainText(it.html);
  const look = fixLook([it.style.left, it.style.top, it.style.width, it.style.height, name, bg, isDoor(name) ? 0 : 1]);
  const narrow = it.style.width < 24 && it.style.height > it.style.width * 2; // 좁고 긴 칸(구급차 등)은 글자를 세로로
  return { ...it.style, ...look.box, color: look.text, ...(narrow ? { writingMode: 'vertical-rl', letterSpacing: '0.05em' } : null) };
};

// 장례식장 외 장소의 "절차 배우기": 시안의 장소별 기본 평면도를 단계별로 짚어줍니다.
export default function LearnPlan() {
  const { place } = useParams();
  const plan = PLANS[place];
  const [sp] = useSearchParams();
  const [i, setI] = useState(() => Math.max(0, (Number(sp.get('step')) || 1) - 1));
  const [zoom, setZoom] = useState(false);
  const total = plan ? plan.sections.reduce((a, s) => a + s.steps.length, 0) : 0;
  useEffect(() => { if (plan) saveResume(place, i + 1, total); }, [place, i]);
  if (!plan) return <Navigate to="/app" replace />;

  // 섹션(출국/입국 등)을 한 줄로 펼친 단계 목록
  const steps = plan.sections.flatMap((s, si) => s.steps.map((text, k) => ({ text, no: k + 1, si, section: s })));
  const cur = steps[Math.min(i, steps.length - 1)];
  const last = steps.length - 1;
  const markerOf = (it) => ({ si: it.k === 'o' ? 1 : 0, no: Number(it.html) });

  const here = plan.items.find((it) => (it.k === 'n' || it.k === 'o') && markerOf(it).si === cur.si && markerOf(it).no === cur.no);
  const MAP_W = 350;
  const scale = MAP_W / plan.map.w;

  const map = (
    <div style={{ position: 'relative', width: plan.map.w, height: plan.map.h, borderRadius: 10, background: PLAN.base, overflow: 'hidden' }}>
      {plan.items.map((it, k) => {
        if (it.k === 'r' || it.k === 'f') {
          return <div key={k} className={'pl-' + it.k} style={planLook(it)} dangerouslySetInnerHTML={{ __html: it.html }} />;
        }
        const m = markerOf(it);
        const on = m.si === cur.si && m.no === cur.no;
        return <div key={k} className={`pl-${it.k} ${on ? 'pl-on' : 'pl-dim'}`} style={it.style}>{it.html}</div>;
      })}
      {here && (
        <div className="glide" aria-hidden="true" style={{ position: 'absolute', left: here.style.left - 7, top: here.style.top - 7, width: 42, height: 42, borderRadius: '50%', border: `3px solid ${cur.si === 1 ? '#E0702A' : '#2F6BFF'}`, boxShadow: '0 0 0 4px rgba(255,255,255,0.7)', pointerEvents: 'none' }} />
      )}
    </div>
  );

  return (
    <div className="screen">
      <LearnHeader title={`${plan.name} · 절차 배우기`} no={i + 1} total={steps.length} />

      <div style={{ position: 'relative', width: MAP_W, height: plan.map.h * scale, margin: '16px auto 0', flexShrink: 0 }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>{map}</div>
        <button type="button" onClick={() => setZoom(true)} aria-label="평면도 크게 보기"
          style={{ position: 'absolute', right: 6, bottom: 6, height: 32, padding: '0 10px', border: 0, borderRadius: 999, background: 'rgba(255,255,255,0.92)', boxShadow: '0 2px 6px rgba(0,0,0,.2)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: '#1D2433' }}>
          <ZoomIcon />크게
        </button>
      </div>

      <div className="scroll" style={{ flexGrow: 1, margin: '16px 20px 0', padding: 20, borderRadius: 20, background: '#FFFFFF', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {plan.tag && <span style={{ padding: '4px 10px', borderRadius: 999, background: plan.tag.bg, color: plan.tag.color, fontSize: 12, fontWeight: 700 }}>{plan.tag.text}</span>}
          <span style={{ padding: '4px 10px', borderRadius: 999, background: '#EEF0F4', color: cur.section.color === '#2F6BFF' || !cur.section.color ? '#2F6BFF' : cur.section.color, fontSize: 12, fontWeight: 700 }}>{cur.section.title}</span>
        </div>
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 30, height: 30, flexShrink: 0, borderRadius: '50%', background: cur.si === 1 ? '#E0702A' : '#2F6BFF', color: '#FFFFFF', fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{cur.no}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#6F7584' }}>{cur.no}단계</span>
        </div>
        <h1 style={{ margin: '10px 0 0', fontSize: 22, lineHeight: 1.4, fontWeight: 800, letterSpacing: '-0.02em' }}>{cur.text}</h1>
        <div style={{ marginTop: 'auto', paddingTop: 14, fontSize: 12, lineHeight: 1.6, color: '#5E6573' }}>{plan.sub} · {plan.note}</div>
      </div>

      <LearnFooter onPrev={() => setI(Math.max(0, i - 1))} onNext={() => setI(Math.min(last, i + 1))} isLast={i === last} playTo={`/app/play/${place}`} />

      {zoom && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'rgba(29,36,51,0.94)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 60, flexShrink: 0, padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#FFFFFF' }}>
            <span style={{ fontSize: 15, fontWeight: 800 }}>{plan.name} 평면도</span>
            <button type="button" onClick={() => setZoom(false)} style={{ minHeight: 44, padding: '0 14px', border: 0, borderRadius: 12, background: '#F2B84B', color: '#1D2433', fontSize: 14, fontWeight: 800 }}>닫기</button>
          </div>
          <div className="scroll no-zoom" style={{ flexGrow: 1, padding: 16 }}>{map}</div>
          <p style={{ margin: 0, padding: '0 16px 24px', fontSize: 12, color: '#AEB5C3' }}>좌우로 밀어서 볼 수 있어요.</p>
        </div>
      )}
    </div>
  );
}
