import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { GUIDES } from '../data/guides.js';
import { OFFICIAL, UPDATED } from '../data/official.js';
import CorrectionSheet from '../components/CorrectionSheet.jsx';
import { BackIcon, PlaceIcon } from '../components/Icons.jsx';
import './guide.css';

// 장소 안내: 이용 순서(동선)와 준비물 체크리스트
export default function GuideRoute() {
  const { place } = useParams();
  if (!GUIDES[place]) return <Navigate to="/app" replace />;
  return <Guide key={place} place={place} />;
}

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
    <div className="gd skin">
      <div className="gd-top">
        <Link to="/app#places" className="gd-back"><BackIcon />장소 목록</Link>
      </div>

      <div className="gd-head sign-plate">
        <i className="screw tl" aria-hidden="true" /><i className="screw tr" aria-hidden="true" />
        <span className="gd-icon tile" aria-hidden="true" style={{ background: P.chip[0] }}><PlaceIcon id={place} color={P.chip[1]} size={26} /></span>
        <span className="gd-cat">{P.cat}</span>
        <h1>{P.name}</h1>
        <p>{P.desc}</p>
      </div>
      <div className="gd-actions">
        <Link to={`/app/learn/${place}`} className="press press-sign">평면도로 단계별 체험</Link>
      </div>

      <section className="gd-panel raise" aria-labelledby="gd-steps">
        <h2 id="gd-steps">이용 순서</h2>
        <ol className="gd-steps">
          {P.steps.map((s, i) => (
            <li key={i}><b className="sphere" aria-hidden="true">{i + 1}</b><span>{s}</span></li>
          ))}
        </ol>
      </section>

      <section className="gd-panel raise" aria-labelledby="gd-check">
        <div className="gd-check-head">
          <h2 id="gd-check">챙길 것</h2>
          <span className={done === total && total > 0 ? 'gd-count all' : 'gd-count'}>{done} / {total}</span>
        </div>
        <div className="gd-track" role="progressbar" aria-label="준비한 항목" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
          <div className="gd-fill mv" style={{ width: `${pct}%` }} />
        </div>

        {groups.map((g) => (
          <div key={g.pre} className="gd-group">
            <h3>{g.title}</h3>
            {g.list.length === 0 && <p className="gd-empty">따로 필요한 서류는 없어요.</p>}
            {g.list.map((it, i) => {
              const key = g.pre + i;
              const on = !!checked[key];
              return (
                <button key={key} type="button" onClick={() => toggle(key)} aria-pressed={on} className={on ? 'gd-item on' : 'gd-item'}>
                  <span className="gd-box">
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">{on && <path className="draw" d="M5 12l5 5 9-10" />}</svg>
                  </span>
                  <span className="gd-text">
                    <span className="gd-label">{it.label}</span>
                    {it.note && <span className="gd-note">{it.note}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </section>

      <aside className="gd-tip">
        <strong>미리 알아두면 좋아요</strong>
        <p>{P.tip}</p>
      </aside>

      <div className="gd-info raise">
        <p><strong>마지막 업데이트</strong> {UPDATED[place]}</p>
        {(OFFICIAL[place] || []).length > 0 && (
          <div className="gd-links">
            <strong>공식 안내</strong>
            {OFFICIAL[place].map((o) => (
              <a key={o.url} href={o.url} target="_blank" rel="noopener noreferrer">{o.name} ↗</a>
            ))}
          </div>
        )}
        <p className="gd-fine">장소마다 절차가 조금씩 다를 수 있어요. 가기 전에 공식 안내를 한 번 더 확인하세요.</p>
        <button type="button" onClick={() => setFixOpen(true)} className="press press-paper gd-fix">실제와 다른 곳 알려주기</button>
      </div>

      {fixOpen && <CorrectionSheet place={place} placeName={P.name} steps={P.steps} onClose={() => setFixOpen(false)} />}
    </div>
  );
}
