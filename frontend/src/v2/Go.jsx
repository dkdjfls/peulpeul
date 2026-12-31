// 당일 따라가기 (시안 05, DESIGN.md 3절)
// 당일이 아니면 "미리 보기"라서 진행을 저장하지 않아요. 보고 있는 단계는 주소의 n 에 있어요.
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon, IconButton, Sheet } from './ui.jsx';
import Map3D from './map/Map3D.jsx';
import { mapOf } from './map/places.js';
import { withVisit } from './Prepare.jsx';
import { Call119, LostSheet } from './VisitHome.jsx';
import WrongSheet from './sheets/WrongSheet.jsx';
import { DateSheet } from './sheets/pickers.jsx';
import { placeOf } from '../data/visitPlaces.js';
import { mapIdOf, stationsOf, stepsOf } from '../data/steps.js';
import { updateVisit } from '../store.js';
import { getSettings } from '../settings.js';
import { dateText, isLive } from '../visits.js';

// 작은 휴대폰이나 큰 글자에서는 지도를 줄여 할 말이 먼저 보이게 해요
const mapHeight = () => (window.innerWidth < 500 && window.innerHeight / window.innerWidth < 1.95) || ['lg', 'xl'].includes(getSettings().fontSize) ? 210 : 310;
const HELP = '처음 와서 잘 모르겠어요. 도와주시겠어요?';

// 할 말 크게 보기 (시안 05-14)
function BigSay({ text, onClose }) {
  const box = useRef(null);
  useEffect(() => { const b = document.activeElement; box.current.querySelector('button').focus(); return () => b?.focus?.({ preventScroll: true }); }, []);
  return (
    <section ref={box} className="big-say" role="dialog" aria-modal="true" aria-label="할 말 크게 보기" onKeyDown={(e) => { if (e.key === 'Escape') onClose(); if (e.key === 'Tab') e.preventDefault(); }}>
      <div className="v-top" style={{ paddingLeft: 8 }}><IconButton n="x" label="닫기" onClick={onClose} /></div>
      <div><p className="sub">직원에게 화면을 보여줘도 돼요</p><p className="big">{text}</p></div>
    </section>
  );
}

export const Go = withVisit(({ v }) => {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const view = v.place === 'airport' && ['a', 'c'].includes(sp.get('view')) && sp.get('view') !== v.variant ? sp.get('view') : '';
  const variant = view || v.variant;
  const live = isLive(v) && !view;
  const list = stepsOf(v.place, variant);
  const clamp = (n) => Math.max(1, Math.min(list.length, n || 1));
  const n = clamp(live ? v.go.step : Number(sp.get('n')) || (view ? 1 : v.go.step));
  const x = list[n - 1];
  const [open, setOpen] = useState(''); // stuck | say | wrong | date
  const [end, setEnd] = useState(false);
  const [lost, setLost] = useState(false);
  const [tall] = useState(mapHeight);
  const title = useRef(null); const first = useRef(true); const body = useRef(null);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (body.current) body.current.scrollTop = 0;
    title.current?.focus({ preventScroll: true });
  }, [n, end]);

  const p = placeOf(v.place);
  const q = (o) => { const u = new URLSearchParams({ ...(view && { view }), ...o }); return u.size ? `?${u}` : ''; };
  const go = (to, patch = {}) => {
    if (live) updateVisit(v.id, { go: { ...v.go, ...patch, step: to } });
    else setSp(q({ n: String(to) }), { replace: true });
  };
  const mark = (key) => (live && !v.go[key].includes(n) ? { [key]: [...v.go[key], n] } : {});
  const next = (patch = {}) => { setOpen(''); if (n < list.length) go(n + 1, patch); else { if (live) updateVisit(v.id, { go: { ...v.go, ...patch } }); setEnd(true); } };
  const done = () => next(live ? { skipped: v.go.skipped.filter((k) => k !== n) } : {});
  const toMap = (ask) => nav(`/app/visit/${v.id}/map${q({ now: String(n), ...(ask && { ask: '1' }) })}`);
  const home = () => nav('/app');

  if (end) {
    const hard = [...new Set([...v.go.stuck, ...v.go.skipped])].sort((a, b) => a - b);
    return (
      <main className="screen v grad">
        <div className="scroll v-body" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 76 }}>
          <h1 ref={title} tabIndex={-1} style={{ outline: 'none' }}>{live ? '잘 다녀오셨어요' : '끝까지 미리 봤어요'}</h1>
          <p className="sub" style={{ marginTop: 6 }}>{live ? '이제 아는 곳이에요' : v.date && !view ? `${dateText(v.date)}에 다시 한 단계씩 보여 드릴게요` : '그날 다시 한 단계씩 보여 드릴게요'}</p>
          <img className="float pop-up" src={p.big} alt="" style={{ width: 210, height: 210, objectFit: 'contain', margin: 'auto' }} />
        </div>
        <div className="v-foot">
          {live && hard.length > 0 && <button type="button" className="cta light" style={{ marginBottom: 10 }} onClick={() => setLost(true)}>막힌 곳 다시 볼 것에 넣기</button>}
          {!live && !view && <button type="button" className="cta light" style={{ marginBottom: 10 }} onClick={() => { updateVisit(v.id, { result: 'good' }); home(); }}>벌써 다녀왔어요</button>}
          <button type="button" className="cta" onClick={() => { if (live) updateVisit(v.id, { result: 'good' }); home(); }}>마치기</button>
          <button type="button" className="link" style={{ width: '100%', marginTop: 4 }} onClick={() => setEnd(false)}>마지막 단계로 돌아가기</button>
        </div>
        {lost && <LostSheet v={v} chosen={hard} onClose={() => setLost(false)} onDone={home} />}
      </main>
    );
  }

  const mapId = mapIdOf(v.place, variant);
  const stops = stationsOf(v.place, variant);
  const place = x.at && mapOf(mapId).at[x.at].label;
  const last = n === list.length;
  return (
    <main className="screen v white">
      <div className="v-top" style={{ padding: '0 8px' }}>
        <IconButton n="x" label="따라가기 닫기" onClick={() => nav(view ? `/app/visit/${v.id}/steps?view=${view}` : `/app/visit/${v.id}`)} />
        <div className="dashes" role="img" aria-label={`${list.length}단계 중 ${n}단계`}>{list.map((s) => <i key={s.n} className={s.n <= n ? 'on' : ''} />)}</div>
        <IconButton n="map" label="전체 지도 보기" onClick={() => toMap(false)} />
      </div>
      <div ref={body} className="scroll v-body go-body">
        <div className="step-in" key={n}>
          <p className="sub">{!live && '미리 보기 · '}{x.room}</p>
          <h1 ref={title} tabIndex={-1} style={{ fontSize: 22, marginTop: 2, outline: 'none' }}>{x.title}</h1>
          {x.text && <p className="sub" style={{ marginTop: 6, fontSize: 15 }}>{x.text}</p>}
        </div>
        {v.place === 'er' && <div style={{ marginTop: 12 }}><Call119 flush /></div>}
        <div className="map-card">
          {/* 단계가 바뀌면 같은 지도가 다음 자리로 움직여요 */}
          {stops.length > 0 && <div style={x.at ? undefined : { display: 'none' }}><Map3D key={mapId + variant} mapId={mapId} variant={variant} ids={stops.map((s) => s.id)} focus={x.at || stops[0].id} label={place ? `${place} 위치` : '지도'} height={tall}
            pins={x.at ? [{ id: x.at, text: place, tone: '' }] : []} /></div>}
          {!x.at && <img src={p.img} alt="" className="map-none" />}
        </div>
        <div className="step-in" key={`s${n}`} style={{ display: 'flex', flexDirection: 'column' }}>
          {x.say && <><small className="sub" style={{ alignSelf: 'flex-end', margin: '14px 2px 6px', fontSize: 13 }}>이렇게 말하세요</small>
            <button type="button" className="say" aria-label={`${x.say} 크게 보기`} onClick={() => setOpen('say')}>{x.say}</button></>}
          {x.tip && <p className="sub" style={{ marginTop: 14 }}>{x.tip}</p>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 10 }}>
          {n > 1 ? <button type="button" className="link" onClick={() => go(n - 1)}>앞 단계 보기</button> : <span />}
          {live && v.place === 'license' && n > 1 && <button type="button" className="link" onClick={() => setOpen('date')}>오늘은 여기까지</button>}
        </div>
      </div>
      <div className="v-foot pair"><button type="button" className="cta light" onClick={() => setOpen('stuck')}>막혔어요</button><button type="button" className="cta" onClick={done}>{!live ? (last ? '다 봤어요' : '다음') : last ? '다녀왔어요' : '했어요'}</button></div>

      {open === 'stuck' && (
        <Sheet title="괜찮아요. 어떤 게 막혔나요?" onClose={() => setOpen('')}>
          {[['어디로 가야 할지 모르겠어요', () => { if (live) go(n, mark('stuck')); toMap(true); }],
            ['무슨 말을 할지 모르겠어요', () => { if (live) go(n, mark('stuck')); setOpen('say'); }],
            ['안내가 실제와 달라요', () => setOpen('wrong')],
            ['이 단계는 건너뛸래요', () => next(mark('skipped'))]].map(([name, act]) => <button key={name} type="button" className="row" onClick={act}><span className="grow">{name}</span><Icon n="next" size={18} /></button>)}
        </Sheet>
      )}
      {open === 'say' && <BigSay text={x.say || HELP} onClose={() => setOpen('')} />}
      {open === 'wrong' && <WrongSheet place={v.place} target={`${n}. ${x.name}`} onClose={() => setOpen('')} />}
      {open === 'date' && <DateSheet title="다음에는 언제 가세요?" sub={`${n}단계부터 이어서 보여 드릴게요.`} value={null} onClose={() => setOpen('')} onPick={(date) => { updateVisit(v.id, { date }); home(); }} />}
    </main>
  );
});
