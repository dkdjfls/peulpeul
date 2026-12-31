// 챙기기 · 순서 보기 · 지도 (시안 03, 04)
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon, IconButton } from './ui.jsx';
import Map3D from './map/Map3D.jsx';
import { mapOf } from './map/places.js';
import { placeOf } from '../data/visitPlaces.js';
import { mapIdOf, stationsOf, stepsOf } from '../data/steps.js';
import { guideFor } from '../data/variants.js';
import { checklistText, shareText } from '../share.js';
import { updateVisit, useData } from '../store.js';
import { packOf } from '../visits.js';

export const withVisit = (Screen) => function VisitScreen() {
  const { id } = useParams();
  const v = useData().visits.find((x) => x.id === id);
  return v ? <Screen v={v} /> : <Navigate to="/app" replace />;
};

// 공항은 출국·입국을 바꿔 볼 수 있어요 (국내선 방문은 빼고). 주소의 ?view= 로 기억해요
function useWay(v) {
  const [sp, setSp] = useSearchParams();
  const both = v.place === 'airport' && v.variant !== 'b';
  const variant = both && ['a', 'c'].includes(sp.get('view')) ? sp.get('view') : v.variant;
  const seg = both && <div className="seg">{[['a', '출국'], ['c', '입국']].map(([k, name]) => <button key={k} type="button" aria-pressed={variant === k} onClick={() => setSp(k === v.variant ? {} : { view: k }, { replace: true })}>{name}</button>)}</div>;
  return { variant, seg, query: variant !== v.variant ? `?view=${variant}` : '' };
}

export const Pack = withVisit(({ v }) => {
  const nav = useNavigate();
  const { variant, seg, query } = useWay(v);
  const [toast, setToast] = useState('');
  const { all, left, tip } = packOf(v, variant);
  const on = v.checked[variant] || [];
  const p = placeOf(v.place);
  const flip = (k) => updateVisit(v.id, { checked: { ...v.checked, [variant]: on.includes(k) ? on.filter((x) => x !== k) : [...on, k] } });
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);
  const share = async () => {
    const g = guideFor(v.place, variant);
    const name = seg ? `${p.name} ${variant === 'c' ? '입국' : '출국'}` : p.name;
    const r = await shareText(`${name} 준비물`, checklistText({ name, docs: g.docs, items: g.items, checked: Object.fromEntries(on.map((k) => [k, true])), url: `${window.location.origin}/app` }));
    if (r === 'copied') setToast('준비물을 복사했어요'); if (r === 'fail') setToast('공유하지 못했어요');
  };
  return (
    <main className="screen v">
      <div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="prev" label="뒤로" onClick={() => nav(`/app/visit/${v.id}`)} /><IconButton n="share" label="준비물 보내기" onClick={share} /></div>
      <div className="scroll v-body">
        <div style={{ display: 'flex', alignItems: 'center', minHeight: 86, paddingBottom: 10 }}>
          <div style={{ flex: 1 }} aria-live="polite"><p className="sub">{p.name}</p><h1 style={{ fontSize: 21, marginTop: 2 }}>{!left.length ? '다 챙겼어요, 마음 편히 가요' : left.length === all.length ? `${all.length}가지를 챙겨 주세요` : `${left.length}가지만 더 챙기면 돼요`}</h1></div>
          <img src={p.img} alt="" style={{ width: 72, height: 72, objectFit: 'contain' }} />
        </div>
        {seg}
        <div className="card2" style={{ padding: '4px 18px' }}>
          {all.map((x) => (
            <button key={x.key} type="button" role="checkbox" aria-checked={on.includes(x.key)} className="check" onClick={() => flip(x.key)}>
              <span style={{ flex: 1 }}><b>{x.label}</b>{x.note && !on.includes(x.key) && <small>{x.note}</small>}</span><span className={`tick2 ${on.includes(x.key) ? 'on' : ''}`}><Icon n="check" size={16} /></span>
            </button>
          ))}
        </div>
        <div style={{ padding: '22px 4px 0' }}><b style={{ fontSize: 15 }}>알아 두세요</b><p className="sub" style={{ marginTop: 4 }}>{tip}</p></div>
      </div>
      {!left.length && <div className="v-foot"><button type="button" className="cta" onClick={() => nav(`/app/visit/${v.id}/steps${query}`)}>순서 보러 가기</button></div>}
      {toast && <div className="v-toast" role="status">{toast}</div>}
    </main>
  );
});

export const Steps = withVisit(({ v }) => {
  const nav = useNavigate();
  const { variant, seg, query } = useWay(v);
  const list = stepsOf(v.place, variant);
  const map = `/app/visit/${v.id}/map${query}`;
  useEffect(() => { if (variant === v.variant && !v.stepsSeen) updateVisit(v.id, { stepsSeen: true }); }, [variant]);
  return (
    <main className="screen v white">
      <div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="prev" label="뒤로" onClick={() => nav(`/app/visit/${v.id}`)} /><IconButton n="map" label="지도로 보기" onClick={() => nav(map)} /></div>
      <div className="scroll v-body">
        <p className="sub" style={{ textAlign: 'center' }}>{placeOf(v.place).name}</p>
        <h1 style={{ fontSize: 20, textAlign: 'center', margin: '2px 0 22px' }}>{variant === 'c' ? '내려서' : '들어가서'} 나올 때까지 {list.length}단계예요</h1>
        {seg}
        <ol className="steps2" style={{ padding: '0 6px' }}>{list.map((x) => <li key={x.n}><span className="no" aria-hidden="true">{x.n}</span><span style={{ paddingTop: 5 }}><b>{x.name}</b><small>{x.room}</small></span></li>)}</ol>
      </div>
      <div className="v-foot"><button type="button" className="cta" onClick={() => nav(`/app/practice/${v.place}`)}>연습해 볼게요</button></div>
    </main>
  );
});

// 받침에 맞춰 "이/가"
const askOf = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return `${w}${c >= 0 && c < 11172 && c % 28 ? '이' : '가'} 어디예요?`; };

export const VisitMap = withVisit(({ v }) => {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const variant = v.place === 'airport' && ['a', 'c'].includes(sp.get('view')) ? sp.get('view') : v.variant;
  const mapId = mapIdOf(v.place, variant);
  const at = mapOf(mapId).at;
  const stops = stationsOf(v.place, variant);
  // 따라가기에서 왔으면 now = 지금 단계 번호, ask = 어디로 갈지 막혔을 때
  const cur = stepsOf(v.place, variant)[Number(sp.get('now')) - 1];
  const back = () => { const u = new URLSearchParams({ ...(variant !== v.variant && { view: variant }), ...(cur && { n: String(cur.n) }) }); nav(`/app/visit/${v.id}/${cur ? 'go' : 'steps'}${u.size ? `?${u}` : ''}`); };
  const name = v.place === 'airport' ? { a: '공항 출국 지도', b: '공항 국내선 지도', c: '공항 입국 지도' }[variant] : `${placeOf(v.place).name} 지도`;
  return (
    <main className="screen v white">
      <div className="v-top" style={{ padding: '0 8px' }}><IconButton n="x" label="지도 닫기" onClick={back} /><strong style={{ fontSize: 16 }}>{name}</strong><span style={{ width: 44 }} /></div>
      <div className="scroll v-body no-zoom">
        <Map3D key={mapId + variant} mapId={mapId} variant={variant} ids={stops.map((x) => x.id)} label={name} height={430}
          pins={stops.map((x, i) => ({ id: x.id, text: at[x.id].label, badge: i + 1, tone: x.id === cur?.at ? 'on' : '' }))} />
        {cur && <p style={{ marginTop: 14, fontSize: 16, fontWeight: 700, lineHeight: 1.5 }}>{cur.at ? `지금은 ${at[cur.at].label} 차례예요` : '지금 할 일은 이 지도에 없는 곳에서 해요'}</p>}
        {sp.get('ask') && <><small className="sub" style={{ alignSelf: 'flex-end', margin: '8px 2px 6px', fontSize: 13 }}>안내 직원에게 이렇게 물어보세요</small><span className="say">{cur?.at ? askOf(at[cur.at].label) : '처음 와서 잘 모르겠어요. 도와주시겠어요?'}</span></>}
        <p className="sub" style={{ marginTop: 14 }}>일반적인 구조를 단순하게 그렸어요.<br />실제 배치는 장소마다 달라요.</p>
      </div>
    </main>
  );
});
