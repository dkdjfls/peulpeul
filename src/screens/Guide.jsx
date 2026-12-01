import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { GUIDES } from '../data/guides.js';
import { OFFICIAL, UPDATED } from '../data/official.js';
import CorrectionSheet from '../components/CorrectionSheet.jsx';

// 시안 "장소 안내" — 미션 순서와 준비물 체크리스트
export default function GuideRoute() {
  const { place } = useParams();
  if (!GUIDES[place]) return <Navigate to="/app" replace />;
  return <Guide key={place} place={place} />;
}

const wrap = { maxWidth: 1200, margin: '0 auto' };
const box = { flex: '1 1 100%', minWidth: 0, background: '#FFFFFF', border: '1px solid #E3E1DA', borderRadius: 20, padding: 24 };
const ghost = { display: 'inline-flex', alignItems: 'center', minHeight: 50, padding: '0 20px', borderRadius: 12, background: '#FFFFFF', border: '1px solid #D5D2C9', color: '#1B1E23', fontSize: 15, fontWeight: 700 };

function Guide({ place }) {
  const P = GUIDES[place];
  const [checked, setChecked] = useState({});
  const toggle = (key) => setChecked((c) => ({ ...c, [key]: !c[key] }));
  const [fixOpen, setFixOpen] = useState(false);

  const groups = [
    { title: '필요 서류', pre: 'd', list: P.docs },
    { title: '준비물', pre: 'i', list: P.items },
  ];
  const total = P.docs.length + P.items.length;
  const done = Object.values(checked).filter(Boolean).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div style={{ color: '#1B1E23', background: '#F6F5F1', }}>
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E3E1DA' }}>
        <div style={{ ...wrap, padding: '14px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Link to="/app#places" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, fontWeight: 500, color: '#3A3F47' }}>← 장소 목록</Link>
        </div>
      </header>

      <section style={{ ...wrap, padding: '40px 24px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20 }}>
        <div style={{ flex: '1 1 420px', minWidth: 0 }}>
          <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 999, background: P.chip[0], color: P.chip[1], fontSize: 13, fontWeight: 700 }}>{P.cat}</span>
          <h1 style={{ margin: '12px 0 0', fontSize: 40, lineHeight: 1.25, fontWeight: 800, letterSpacing: '-0.03em' }}>{P.name}</h1>
          <p style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.7, color: '#4A4F58' }}>{P.desc}</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link to={`/app/learn/${place}`} style={ghost}>단계별 체험</Link>
          <button type="button" onClick={() => setFixOpen(true)} style={{ ...ghost, cursor: 'pointer', color: '#B23A2E', borderColor: '#F0C9C2' }}>정보 수정 요청</button>
        </div>
      </section>

      <main style={{ ...wrap, padding: '8px 24px 64px', display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <aside style={box}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>준비사항 · 준비물과 필요 서류</h2>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#1E7A4F' }}>{done} / {total} 준비</span>
          </div>
          <div style={{ margin: '12px 0 8px', height: 6, borderRadius: 3, background: '#ECEAE4' }}>
            <div className="mv" style={{ height: 6, borderRadius: 3, background: '#1E7A4F', width: `${pct}%` }} />
          </div>

          {groups.map((g) => (
            <div key={g.pre}>
              <div style={{ marginTop: 16, fontSize: 13, fontWeight: 800, color: '#5C616A' }}>{g.title}</div>
              {g.list.length === 0 && (
                <p style={{ margin: '8px 0 0', padding: '12px 14px', borderRadius: 12, background: '#F6F5F1', fontSize: 14, color: '#4A4F58' }}>따로 필요한 서류는 없어요.</p>
              )}
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {g.list.map((it, i) => {
                  const key = g.pre + i;
                  const on = !!checked[key];
                  return (
                    <button key={key} type="button" onClick={() => toggle(key)} aria-pressed={on}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minHeight: 48, padding: 10, border: 0, borderRadius: 10, background: 'transparent', textAlign: 'left' }}>
                      <span style={{ width: 22, height: 22, flexShrink: 0, borderRadius: 6, border: `2px solid ${on ? '#1E7A4F' : '#B9B4A8'}`, background: on ? '#1E7A4F' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">{on && <path className="draw" d="M5 12l5 5 9-10" />}</svg>
                      </span>
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 15, fontWeight: 700, color: on ? '#B5A58E' : '#1B1E23', textDecoration: on ? 'line-through' : 'none', textDecorationColor: '#B5A58E', transition: 'color .2s ease-out' }}>{it.label}</span>
                        {it.note && <span style={{ fontSize: 13, lineHeight: 1.5, color: on ? '#B5A58E' : '#6B7079', textDecoration: on ? 'line-through' : 'none', textDecorationColor: '#B5A58E' }}>{it.note}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <p style={{ margin: '18px 0 0', padding: '12px 14px', borderRadius: 12, background: '#FDF3EA', fontSize: 13, lineHeight: 1.6, color: '#5E3A14' }}><strong style={{ color: '#8A4A12' }}>팁 </strong>{P.tip}</p>
        </aside>

        <section style={box}>
          <h2 style={{ margin: '0 0 16px', fontSize: 20, fontWeight: 800 }}>미션 · 이용 순서</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {P.steps.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: 48, padding: '6px 4px' }}>
                <span style={{ width: 30, height: 30, flexShrink: 0, borderRadius: '50%', background: '#1F4FD1', color: '#FFFFFF', fontSize: 13, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</span>
                <span style={{ fontSize: 15, lineHeight: 1.5 }}>{s}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <div style={{ ...wrap, padding: '0 24px 56px' }}>
        <div style={{ padding: '16px 18px', borderRadius: 16, background: '#FFFFFF', border: '1px solid #E3E1DA', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 14, lineHeight: 1.6, color: '#4A4F58' }}>
          <div>
            <div><strong style={{ color: '#1B1E23' }}>마지막 업데이트</strong> {UPDATED[place]}</div>
            <div>
              <strong style={{ color: '#1B1E23' }}>공식 안내</strong>{' '}
              {(OFFICIAL[place] || []).map((o, i) => (
                <span key={o.url}>{i > 0 && ' · '}<a href={o.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>{o.name} ↗</a></span>
              ))}
            </div>
            <div style={{ fontSize: 13, color: '#6B7079' }}>장소마다 절차가 조금씩 다를 수 있어요. 가기 전에 공식 안내를 한 번 더 확인하세요.</div>
          </div>
          <button type="button" onClick={() => setFixOpen(true)} style={{ minHeight: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #F0C9C2', background: '#FDF1EE', color: '#B23A2E', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>실제와 달라요 · 정보 수정 요청</button>
        </div>
      </div>

      {fixOpen && <CorrectionSheet place={place} placeName={P.name} steps={P.steps} onClose={() => setFixOpen(false)} />}
    </div>
  );
}
